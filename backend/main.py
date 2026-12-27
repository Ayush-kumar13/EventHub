import os
from database import Base, engine, get_db
from pathlib import Path
import jwt
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI, Depends, HTTPException, status,Request
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session
from pwdlib import PasswordHash
from database import Base, engine, get_db
import models
from schemas import UserLogin, UserCreate, EventCreate ,EventUpdate ,BookingCreate,BookingResponse,BookingConfirmation
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware  
from sqlalchemy import select
from contextlib import asynccontextmanager
from redis_client import redis_client,logger
from redis_client import set_cache,get_cache,delete_cache,invalidate_event_list_cache,check_rate_limit,set_hash,get_hash,update_hash_field,add_to_queue, get_from_queue,add_to_set,check_set_member,remove_from_set,count_set_members,add_to_sorted_set,increase_sorted_set_score,get_top_ranked_members
import hashlib
import json
env_file = Path(__file__).resolve().parent / ".env"
if env_file.is_file():
    for line in env_file.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        value = value.strip().strip("\"'")
        os.environ.setdefault(name.strip(), value)

Bearer_scheme = HTTPBearer()

password_hash = PasswordHash.recommended()

Base.metadata.create_all(bind=engine)

# create_all() creates missing tables but does not add columns to existing ones.
user_columns = {column["name"] for column in inspect(engine).get_columns("users")}
with engine.begin() as connection:
    if "role" not in user_columns:
        connection.execute(text(
            "ALTER TABLE users ADD COLUMN role VARCHAR NOT NULL DEFAULT 'attendee'"
        ))
    if "organizer_status" not in user_columns:
        connection.execute(text(
            "ALTER TABLE users ADD COLUMN organizer_status VARCHAR NOT NULL DEFAULT 'not_applicable'"
        ))

@asynccontextmanager
async def lifespan(app:FastAPI):
    try:
        await redis_client.ping()
        print("Redis connected succesfully!")
    except RedisError as error:
        logger.warning("Redis connection failed :%s",error)
    yield
    await redis_client.aclose()
    print("Redis connection close")




app = FastAPI(
    lifespan=lifespan

)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Frontend ka URL allow kiya
    allow_credentials=True,
    allow_methods=["*"],  # GET, POST, PUT, DELETE sab allow
    allow_headers=["*"],  # Saare headers allow
)






JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is missing")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30





def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(Bearer_scheme), db: Session = Depends(get_db)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="invalid authorization"
            )
        user_id = int(user_id)
    except (jwt.InvalidTokenError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"}
        )
    Current_user = db.query(models.User).filter(models.User.id == user_id).first()
    if Current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="USER NOT FOUND"
        )
    if not Current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="user acc is inactive"
        )
    return Current_user



def checking_user_role(required_role: str):
    def role_checker(
        current_user: models.User = Depends(get_current_user)
    ):
        if current_user.role != required_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action"
            )

        return current_user

    return role_checker







def check_admin_role(current_user:models.User=Depends(get_current_user)):
    if current_user.role !="admin":
        raise HTTPException(status_code=403,
        detail="only admin can perform this action")
    return current_user





def check_approved_organizer(current_user:models.User=Depends(get_current_user)):
    if current_user.role!="organizer":
        raise HTTPException(

            status_code=status.HTTP_403_FORBIDDEN,

            detail="Only organizers can perform this action"

        )
    
    if current_user.organizer_status!="approved":
        raise HTTPException(

            status_code=status.HTTP_403_FORBIDDEN,

            detail="Your organizer account is not approved yet"

        )

    return current_user



def create_token(user_id: int):
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    payload = {
        "sub": str(user_id),
        "exp": expire
    }
    token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return token




def create_rate_limit_dependency(limit, window_seconds, route_name):

    async def rate_limit_check(request: Request):

        user_ip = request.client.host if request.client else "unknown"

        try:
            result = await check_rate_limit(
                key=f"eventhub:v1:rate-limit:{route_name}:{user_ip}",
                limit=limit,
                window_seconds=window_seconds
            )

        except RedisError:
            raise HTTPException(
                status_code=503,
                detail="Rate limiting service is temporarily unavailable."
            )

        if not result["allowed"]:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please try again later.",
                headers={
                    "Retry-After": str(result["retry_after"])
                }
            )

    return rate_limit_check













        



login_rate_limit=create_rate_limit_dependency(
    limit=5,
    window_seconds=60,
    route_name="login"
)
register_rate_limit=create_rate_limit_dependency(
    
    limit=3,
    window_seconds=60,
    route_name="register",
)

#sort
# =========================================================
# STEP 11: GET EVENTS WITH SEARCH, FILTER, SORTING AND PAGINATION
# =========================================================

from fastapi.encoders import jsonable_encoder


@app.get("/events")
async def get_events(

    search: str | None = None,
    location: str | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    sort_by: str = "event_date",
    sort_order: str = "asc",
    page: int = 1,
    page_size: int = 10,
    db: Session = Depends(get_db)

):

    # STEP 1: Basic Validation

    if page < 1:
        raise HTTPException(
            status_code=400,
            detail="Page number must be at least 1"
        )

    if page_size < 1 or page_size > 100:
        raise HTTPException(
            status_code=400,
            detail="Page size must be between 1 and 100"
        )

    if min_price is not None and min_price < 0:
        raise HTTPException(
            status_code=400,
            detail="Minimum price cannot be negative"
        )

    if max_price is not None and max_price < 0:
        raise HTTPException(
            status_code=400,
            detail="Maximum price cannot be negative"
        )

    if min_price is not None and max_price is not None:

        if min_price > max_price:
            raise HTTPException(
                status_code=400,
                detail="Minimum price cannot be greater than maximum price"
            )

    # STEP 2: Validate Sorting

    if sort_by == "event_date":
        sort_column = models.Event.event_date

    elif sort_by == "price":
        sort_column = models.Event.price

    elif sort_by == "title":
        sort_column = models.Event.title

    else:
        raise HTTPException(
            status_code=400,
            detail="Invalid sort_by"
        )

    if sort_order not in ["asc", "desc"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid sort_order"
        )

    # STEP 3: Generate Unique Cache Key

    cache_parameters = {

        "search": search.strip().lower() if search else None,
        "location": location.strip().lower() if location else None,
        "min_price": min_price,
        "max_price": max_price,
        "sort_by": sort_by,
        "sort_order": sort_order,
        "page": page,
        "page_size": page_size

    }

    parameters_string = json.dumps(
        cache_parameters,
        sort_keys=True
    )

    cache_hash = hashlib.sha256(
        parameters_string.encode()
    ).hexdigest()

    cache_key = f"eventhub:v1:events:list:{cache_hash}"

    # STEP 4: Check Redis Cache

    cached_events = await get_cache(cache_key)

    if cached_events is not None:

        print("CACHE HIT")
        

        return cached_events

    print("CACHE MISS")

    # STEP 5: Database Query

    events_query = db.query(models.Event)

    events_query = events_query.filter(
        models.Event.is_active.is_(True)
    )

    # Search

    if search and search.strip():

        search_text = search.strip()

        events_query = events_query.filter(
            models.Event.title.ilike(f"%{search_text}%")
        )

    # Location Filter

    if location and location.strip():

        location_text = location.strip()

        events_query = events_query.filter(
            models.Event.location.ilike(f"%{location_text}%")
        )

    # Minimum Price

    if min_price is not None:

        events_query = events_query.filter(
            models.Event.price >= min_price
        )

    # Maximum Price

    if max_price is not None:

        events_query = events_query.filter(
            models.Event.price <= max_price
        )

    # STEP 6: Count Total Events

    total_events = events_query.count()

    # STEP 7: Sorting

    if sort_order == "asc":

        events_query = events_query.order_by(
            sort_column.asc()
        )

    else:

        events_query = events_query.order_by(
            sort_column.desc()
        )

    # STEP 8: Pagination

    records_to_skip = (page - 1) * page_size

    events = (
        events_query
        .offset(records_to_skip)
        .limit(page_size)
        .all()
    )

    # STEP 9: Prepare Response

    events_list = []

    for event in events:

        single_event = {

            "id": event.id,
            "title": event.title,
            "description": event.description,
            "location": event.location,
            "event_date": event.event_date,
            "price": event.price,
            "total_seats": event.total_seats,
            "available_seats": event.available_seats,
            "organizer_id": event.organizer_id

        }

        events_list.append(single_event)

    total_pages = (
        total_events + page_size - 1
    ) // page_size

    response_data = {

        "total_events": total_events,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "events": events_list

    }

    # STEP 10: Convert Data into JSON-Compatible Format

   ## # hn ese bhi encode kr skte h wase hum 
    # cache_data = jsonable_encoder(response_data)

    # STEP 11: Store Response in Redis

    await set_cache(
        cache_key,
        response_data,
        expiration_time=300
    )

    # STEP 12: Return Response

    return response_data
#DELETE EVENT

@app.delete("/events/{event_id}")
async def delete_event( 
    event_id:int,
    db:Session=Depends(get_db),
    current_user:models.User=Depends(check_approved_organizer)
):
    existing_event=db.query(models.Event).filter(models.Event.id==event_id).first()
    
    if existing_event is None:
        raise HTTPException(
            status_code=404,
            detail="event not found"
        )

    if existing_event.is_active==False:
        raise HTTPException(
            status_code=400,
            detail="event is already inactive"
        )
    existing_event.is_active=False


    try:
        db.commit()
        db.refresh(existing_event)
        await invalidate_event_list_cache()
    except Exception:
        db.rollback() 
        raise HTTPException(
            status_code=500,
            detail="event deletion failed "
        )
    return{
        "message":"Event deleted successfully",
        "event_id":existing_event.id,
        "is_active":existing_event.is_active
    }   






#update event deatails
@app.patch("/events/{event_id}")
async def update_events_here(event_id:int,event_data:EventUpdate,db:Session=Depends(get_db),current_user:models.User=Depends(check_approved_organizer)):
    existing_event=db.query(models.Event).filter(models.Event.id==event_id).first()

    if existing_event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="event not found"
        )
    updated_event_data=event_data.model_dump(exclude_unset=True)

    if "event_date" in updated_event_data:
       new_event_date = updated_event_data["event_date"]
    if new_event_date.tzinfo is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event date must include a time zone"
        )

    if new_event_date <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event date must be in the future"
        )


    if len(updated_event_data)==0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least one field to update "
        )
    for field_name,field_value in updated_event_data.items():
        if field_value is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field_name}cannot be null"
            )

    if "total_seats" in updated_event_data:
        new_total_seats=updated_event_data["total_seats"]  
        booked_seats=(existing_event.total_seats - existing_event.available_seats)
        if new_total_seats<booked_seats:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,

                detail="Total seats cannot be less than already booked seats"
            )



    for field_name,field_value in updated_event_data.items():
        setattr(
            existing_event,
            field_name,
            field_value
        )
         
    if "total_seats" in updated_event_data:
        existing_event.available_seats=(existing_event.total_seats-booked_seats)  

    try:
        db.commit()
        db.refresh(existing_event)   
        await invalidate_event_list_cache()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Event update failed "
        ) 
        # 11. Updated event ka response banaya

    updated_event = {

        "id": existing_event.id,

        "title": existing_event.title,

        "description": existing_event.description,

        "location": existing_event.location,

        "event_date": existing_event.event_date,

        "price": existing_event.price,

        "total_seats": existing_event.total_seats,

        "available_seats": existing_event.available_seats,

        "organizer_id": existing_event.organizer_id

    }

    # 12. Updated event return kiya

    return {

        "message": "Event updated successfully",

        "event": updated_event

    }
    

# CREATE EVENT

@app.post("/events", status_code=status.HTTP_201_CREATED)
async def create_event(event: EventCreate, db: Session = Depends(get_db), current_user: models.User = Depends(check_approved_organizer)):
    if event.event_date.tzinfo is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Event date must include a time zone"
        )
    if event.event_date <= datetime.now(timezone.utc):
        raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Event date must be in the future"
    )

    new_event = models.Event(
        title=event.title,
        description=event.description,
        location=event.location,
        event_date=event.event_date,
        price=event.price,
        total_seats=event.total_seats,
        available_seats=event.total_seats,
        organizer_id=current_user.id
    )
    db.add(new_event)
    db.commit()
    db.refresh(new_event)
    await invalidate_event_list_cache()

    return {
        "message": "event created succesfully",
        "event": {
            "id": new_event.id,
            "title": new_event.title,
            "description": new_event.description,
            "location": new_event.location,
            "event_date": new_event.event_date,
            "price": new_event.price,
            "total_seats": new_event.total_seats,
            "available_seats": new_event.available_seats,
            "organizer_id": new_event.organizer_id
        }
    }


# GET SINGLE EVENT (STEP 8)

@app.get("/events/{event_id}")
def get_single_event(event_id: int, db: Session = Depends(get_db)):
    # 1. Database mein event ko uski ID se search kiya
    event = (
        db.query(models.Event)
        .filter(models.Event.id == event_id)
        .filter(models.Event.is_active == True)
        .first()
    )

    # 2. Check kiya ki event database mein mila ya nahi
    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    # 3. Event ka data dictionary mein return kiya
    return {
        "id": event.id,
        "title": event.title,
        "description": event.description,
        "location": event.location,
        "event_date": event.event_date,
        "price": event.price,
        "total_seats": event.total_seats,
        "available_seats": event.available_seats,
        "organizer_id": event.organizer_id
    }


# =========================================================
# USER PROFILE & AUTH
# =========================================================
@app.get("/me")
def get_my_profile(Current_user: models.User = Depends(get_current_user)):
    return {
        "id": Current_user.id,
        "name": Current_user.name,
        "email": Current_user.email,
        "role": Current_user.role,
        "organizer_status": Current_user.organizer_status,
    }


@app.post("/login")
def login_user(user: UserLogin, db: Session = Depends(get_db), _: None=Depends(login_rate_limit)):
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user is None or not password_hash.verify(user.password, existing_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not existing_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated",
        )
    
    access_token = create_token(existing_user.id)
    return {
        "message": "Login Successfully",
        "access_token": access_token,
        "token_type": "bearer"
    }

# register 
@app.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(user: UserCreate, db: Session = Depends(get_db), _:None=Depends(register_rate_limit)):
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="email already registered"
        )
    hashed_password = password_hash.hash(user.password)

    new_user = models.User(
        name=user.name,
        email=user.email,
        hashed_password=hashed_password,
        role=user.role,organizer_status=(
         "pending"
        if user.role == "organizer"
        else "not_applicable"
)
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {
        "message": "User registerd succesfully",
        "user_id": new_user.id,
        "name": new_user.name,
        "email": new_user.email,"role":new_user.role,
        "organizer_status":new_user.organizer_status
    }


@app.patch("/admin/organizers/{organizer_id}/approve")
def approve_organizer(
    organizer_id:int,
    db:Session=Depends(get_db),
    current_user:models.User=Depends(check_admin_role)
):
    organizer=(db.query(models.User).filter(models.User.id==organizer_id).first())

    if organizer is None:
        raise HTTPException(
            status_code=403,
            detail="user not found"
        )
    if organizer.role != "organizer":
        raise HTTPException(
            status_code=403,
            detail="this user is not organizer "
        )
    if organizer.organizer_status == "approved":
        raise HTTPException(
            status_code=403,
            deatil="Organizer is already approved "
        )
    
    organizer.organizer_status="approved"

    try:
        db.commit()
        db.refresh(organizer)
    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="unable to approve organizer"
        )
    return{
        "message":"organizer approved succesfully",
        "organizer_id":organizer.id,
        "organizer_name":organizer.name,
        "organizer_status":organizer.organizer_status
    }

@app.patch("/admin/organizers/{organizer_id}/reject")
def reject_organizer(organizer_id:int,db:Session=Depends(get_db),current_user:models.User=Depends(check_admin_role)):


    organizer=(db.query(models.User).filter(models.User.id==organizer_id).first())

    if organizer is None:
        raise HTTPException(
            status_code=403,
            detail="user not found"
        )
    if organizer.role!="organizer":
        raise HTTPException(
            status_code=403,
            detail="this user is not an organizer")
   
    organizer.organizer_status = "rejected"

    try:
        db.commit()
        db.refresh(organizer)
    except Exception:
        db.rollback()
        raise HTTPException (

            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,

            detail="Unable to reject organizer"

        )

    return {

        "message": "Organizer rejected successfully",

        "organizer_id": organizer.id,

        "organizer_name": organizer.name,

        "organizer_status": organizer.organizer_status

    } 

@app.get("/admin/organizer/pending")
def get_pending_organizer(db:Session=Depends(get_db),current_user:models.User=Depends(check_admin_role)):
    pending_organizers=(db.query(models.User).filter(models.User.role=="organizer",models.User.organizer_status=="pending").order_by(models.User.id.asc()).all())
    

    organizers_list=[]
    for organizer in pending_organizers:
        organizer_details={
        
        
            "organizer_id":organizer.id,
            "name":organizer.name,"email":organizer.email,"organizer_status":organizer.organizer_status
        }

        organizers_list.append(organizer_details)

    return {
        "total_pending_organizers":len(organizers_list),
        "organizer":organizers_list
    }    
## =========================================================
# ORGANIZER: GET ALL OWN EVENTS
# =========================================================

@app.get("/organizer/events")
def get_organizer_events(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_approved_organizer)
):

    # Get events created by the logged-in organizer
    organizer_events = (
        db.query(models.Event)
        .filter(models.Event.organizer_id == current_user.id)
        .order_by(models.Event.event_date.asc())
        .all()
    )
    events_list = []

    for event in organizer_events:

        event_details = {
            "event_id": event.id,
            "title": event.title,
            "description": event.description,
            "location": event.location,
            "event_date": event.event_date,
            "price": event.price,
            "total_seats": event.total_seats,
            "available_seats": event.available_seats,
            "is_active": event.is_active
        }

        events_list.append(event_details)

    return {
        "organizer_id": current_user.id,
        "organizer_name": current_user.name,
        "total_events": len(organizer_events),
        "events": events_list
    }




@app.post("/admin/create")
def creating_admin(db:Session=Depends(get_db)):
    admin_email=os.getenv("ADMIN_EMAIL")
    admin_password = os.getenv("ADMIN_PASSWORD")
    admin_name = os.getenv("ADMIN_NAME", "EVENTHub Admin")

    if not admin_email or not admin_password:
        raise HTTPException(
            status_code=500,
            detail="Admin credentials are not configured"
        )
    existing_admin = (

        db.query(models.User)

        .filter(models.User.email == admin_email)

        .first()

    ) 
    if existing_admin:

        raise HTTPException(

            status_code=409,

            detail="Admin account already exists"

        )
    hashed_password = password_hash.hash(admin_password)

    new_admin = models.User(

        name=admin_name,

        email=admin_email,

        hashed_password=hashed_password,

        role="admin",

        organizer_status="not_applicable"

    )

    db.add(new_admin)

    try:

        db.commit()

        db.refresh(new_admin)

    except Exception:

        db.rollback()

        raise HTTPException(

            status_code=500,

            detail="Admin creation failed"

        )

    return {

        "message": "Admin created successfully",

        "admin_id": new_admin.id,

        "name": new_admin.name,

        "email": new_admin.email,

        "role": new_admin.role

    }

# =========================================================
# ADMIN: DASHBOARD STATISTICS
# =========================================================

@app.get("/admin/dashboard")
def get_admin_dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin_role)
):

    # Count total users
    total_users = db.query(models.User).count()

    # Count attendees
    total_attendees = (
        db.query(models.User)
        .filter(models.User.role == "attendee")
        .count()
    )

    # Count total organizers
    total_organizers = (
        db.query(models.User)
        .filter(models.User.role == "organizer")
        .count()
    )

    # Count pending organizers
    pending_organizers = (
        db.query(models.User)
        .filter(
            models.User.role == "organizer",
            models.User.organizer_status == "pending"
        )
        .count()
    )

    # Count approved organizers
    approved_organizers = (
        db.query(models.User)
        .filter(
            models.User.role == "organizer",
            models.User.organizer_status == "approved"
        )
        .count()
    )

    # Count rejected organizers
    rejected_organizers = (
        db.query(models.User)
        .filter(
            models.User.role == "organizer",
            models.User.organizer_status == "rejected"
        )
        .count()
    )

    # Count total events
    total_events = db.query(models.Event).count()

    # Count active events
    active_events = (
        db.query(models.Event)
        .filter(models.Event.is_active == True)
        .count()
    )

    # Count inactive events
    inactive_events = (
        db.query(models.Event)
        .filter(models.Event.is_active == False)
        .count()
    )

    return {
        "message": "Admin dashboard statistics",
        "total_users": total_users,
        "total_attendees": total_attendees,
        "total_organizers": total_organizers,
        "organizers": {
            "pending": pending_organizers,
            "approved": approved_organizers,
            "rejected": rejected_organizers
        },
        "events": {
            "total": total_events,
            "active": active_events,
            "inactive": inactive_events
        }
    }


@app.patch("/admin/users/{user_id}/status")
def updating_user(
    user_id:int,
    is_active:bool,
    db:Session=Depends(get_db),
    current_user:models.User=Depends(check_admin_role)
    ):

    user=(db.query(models.User)
    .filter(models.User.id==user_id)
    .first())

    if not user:
        raise HTTPException(
            status_code=404,
            detail="user not found"
        )
    
    if user.role=="admin":
        raise HTTPException(
            status_code=403,
            detail="bad request , you can not modify this user"
        )
    if user.id == current_user.id and is_active is False:
       raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="You cannot deactivate your own account"
    )
    user.is_active=is_active

    db.commit()
    db.refresh(user)

    return{
        "message":"user updated succesfully ",
        "user_id":user.id,
        "is_active":user.is_active
    }


@app.get("/admin/users")
def getting_all_users(db:Session=Depends(get_db),current_user:models.User=Depends(check_admin_role)):
    
    users=(db.query(models.User).order_by(models.User.id.asc()).all())

    users_list=[]
    for user in users:
        user_details={
            "user_id": user.id,

            "name": user.name,

            "email": user.email,

            "role": user.role,

            "organizer_status": user.organizer_status

        }
        users_list.append(user_details)
    return{
        "total_users": len(users_list),
        "users": users_list
    }
        
@app.get("/admin/events")
def getting_all_events(db:Session=Depends(get_db),current_user:models.User=Depends(check_admin_role)):
    events=(db.query(models.Event).order_by(models.Event.id.desc()).all())

    events_list=[]
    for event in events:
        event_details={
            "event_id": event.id,

            "title": event.title,

            "location": event.location,

            "event_date": event.event_date,

            "price": event.price,

            "total_seats": event.total_seats,

            "available_seats": event.available_seats,

            "organizer_id": event.organizer_id,

            "is_active": event.is_active
        } 
        events_list.append(event_details)

    return {

        "total_events": len(events),

        "events": events_list

    }

@app.post("/events/{event_id}/bookings",status_code=status.HTTP_201_CREATED)
async def create_booking(event_id:int,booking:BookingCreate,db:Session=Depends(get_db),current_user:models.User=Depends(get_current_user)):

    if booking.quantity <= 0:
       raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Booking quantity must be greater than zero"
    )

    if current_user.role!="attendee":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
        detail="Only attendees can book events"
    )

    event=(
        db.query(models.Event).filter(models.Event.id==event_id).with_for_update().first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="event not found"
        )    
    
    if not event.is_active:
        raise HTTPException(
            status_code=400,
            detail="This event is not available"
        )
    
    if event.available_seats <= 0:
        raise HTTPException(
               status_code=status.HTTP_400_BAD_REQUEST,

        detail="No seats available for this event"
    )    
    
    if booking.quantity > event.available_seats:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,

        detail=f"Only {event.available_seats} seats are available"
    )

    existing_booking = (
    db.query(models.Booking)
    .filter(
        models.Booking.user_id == current_user.id,
        models.Booking.event_id == event_id,
        models.Booking.status == "confirmed"
    )
    .first()
)
    
    if existing_booking:
      raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="You have already booked this event"
    )
      
   
    total_price=event.price*booking.quantity
    new_booking=models.Booking(
        user_id=current_user.id,
        event_id=event.id,
        quantity=booking.quantity,
        total_price=total_price,
        status="confirmed"
    )
    event.available_seats = event.available_seats - booking.quantity

    try :
        db.add(new_booking)
        db.commit()
        db.refresh(new_booking)
        await invalidate_event_list_cache()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Booking could not be completed"
        ) 
    return BookingConfirmation(
        message="Your booking has been confirmed successfully",
        booking_id=new_booking.id,
        event_id=event.id,
        event_title=event.title,
        quantity=new_booking.quantity,
        total_price=new_booking.total_price,
        booking_status=new_booking.status,
        created_at=new_booking.created_at
    )

@app.get("/my-bookings")
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):

    user_bookings = (
        db.query(models.Booking)
        .filter(models.Booking.user_id == current_user.id)
        .order_by(models.Booking.created_at.desc())
        .all()
    )

    booking_list = []

    for booking in user_bookings:

        event = (
            db.query(models.Event)
            .filter(models.Event.id == booking.event_id)
            .first()
        )

        bookings_details = {
            "booking_id": booking.id,
            "event_id": booking.event_id,
            "event_title": event.title if event else None,
            "event_location": event.location if event else None,
            "event_date": event.event_date if event else None,
            "quantity": booking.quantity,
            "total_price": booking.total_price,
            "booking_status": booking.status,
            "created_at": booking.created_at
        }

        booking_list.append(bookings_details)

    return {
        "user_id": current_user.id,
        "user_name": current_user.name,
        "total_bookings": len(user_bookings),
        "bookings": booking_list
    }  



@app.get("/bookings/{booking_id}")
def get_booking_details(booking_id:int,db:Session=Depends(get_db),current_user:models.User=Depends(get_current_user)):

    booking=(db.query(models.Booking).filter(models.Booking.id==booking_id).first())

    if booking is None:
        raise HTTPException(
            status_code=404,
            detail="booking not found"
        )
    if current_user.id !=booking.user_id:
        raise HTTPException(
            status_code=403,
            detail="You are not allowed to view this booking"
        )
    
    event=(db.query(models.Event).filter(models.Event.id==booking.event_id).first())
    return {
    "message": "event successfully fetched",
    "booking_id": booking.id,
    "user_id": booking.user_id,

    "event": {
        "event_id": event.id if event else None,
        "event_title": event.title if event else None,
        "event_date": event.event_date if event else None
    },

    "quantity": booking.quantity,
    "total_price": booking.total_price,
    "booking_status": booking.status,
    "created_at": booking.created_at
}

    
@app.patch("/bookings/{booking_id}/cancel")
async def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):

    booking = (
        db.query(models.Booking)
        .filter(models.Booking.id == booking_id).with_for_update()
        .first()
    )

    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found"
        )

    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot cancel someone else's booking"
        )

    if booking.status != "confirmed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This booking is already cancelled"
        )

    event = (
        db.query(models.Event)
        .filter(models.Event.id == booking.event_id)
        .first()
    )

    booking.status = "cancelled"

    if event:
        event.available_seats += booking.quantity

    try:
        db.commit()
        db.refresh(booking)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Booking cancellation failed"
        )
    # Cache invalidation commit ke baad, best-effort (taaki DB state corrupt na lage)
    try:
        await invalidate_event_list_cache()
    except RedisError as error:
        return None  # ya logger.warning(...)

    return {
        "message": "Booking cancelled successfully",
        "booking_id": booking.id,
        "booking_status": booking.status,
        "seats_restored": booking.quantity
    }


# =========================================================
# ORGANIZER EVENT BOOKINGS API
# =========================================================

@app.get("/organizer/bookings")
def get_organizer_bookings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_approved_organizer)
):
    # STEP 1: Get all events created by current organizer
    organizer_events = (
        db.query(models.Event)
        .filter(models.Event.organizer_id == current_user.id)
        .all()
    )

    # STEP 2: Create bookings list
    bookings_list = []

    # STEP 3: Get bookings for each organizer event
    for event in organizer_events:
        event_bookings = (
            db.query(models.Booking)
            .filter(models.Booking.event_id == event.id)
            .order_by(models.Booking.created_at.desc())
            .all()
        )

        # STEP 4: Add booking details
        for booking in event_bookings:
            attendee = (
                db.query(models.User)
                .filter(models.User.id == booking.user_id)
                .first()
            )

            booking_details = {
                "booking_id": booking.id,
                "event_id": event.id,
                "event_title": event.title,
                "attendee_id": booking.user_id,
                "attendee_name": attendee.name if attendee else None,
                "attendee_email": attendee.email if attendee else None,
                "quantity": booking.quantity,
                "total_price": booking.total_price,
                "booking_status": booking.status,
                "booking_date": booking.created_at
            }
            bookings_list.append(booking_details)

    # STEP 5: Calculate booking statistics
    total_bookings = len(bookings_list)
    confirmed_bookings = 0
    cancelled_bookings = 0
    total_tickets = 0
    total_revenue = 0

    for booking in bookings_list:
        if booking["booking_status"] == "confirmed":
            confirmed_bookings += 1
            total_tickets += booking["quantity"]
            total_revenue += booking["total_price"]
        elif booking["booking_status"] == "cancelled":
            cancelled_bookings += 1

    # STEP 6: Return organizer booking details
    return {
        "organizer_id": current_user.id,
        "organizer_name": current_user.name,
        "total_events": len(organizer_events),
        "total_bookings": total_bookings,
        "confirmed_bookings": confirmed_bookings,
        "cancelled_bookings": cancelled_bookings,
        "total_tickets_sold": total_tickets,
        "total_revenue": total_revenue,
        "bookings": bookings_list
    }







    

@app.get('/test-redis')
async def test_redis():

    event_data={
        "id":101,
        "title":"Python Workshop",
        "price":499,
        "location":"Noida"
    } 
  

    await set_cache("event:101",event_data)

    cached_event=await get_cache("event:101")
    return{
        "message":"Redis working successfully",
        "event":cached_event
    }
    

@app.get("/test-rate-limit")
async def test_rate_limit(request:Request):
    user_ip=request.client.host
    
    result=await check_rate_limit(
        key=f"eventhub:v1:rate-limit:test:{user_ip}",
        limit=5,
        window_seconds=60
    )
    if not result["allowed"]:
        raise HTTPException(
            status_code=429,
            detail="Too many requests .Try again later",
            headers={
                "Retry-After ":str(result["retry_after"])
            }
        )
    return {
        "message":"Request allowed",
        "remaining_requests":result["remaining"]
    }
    
    

@app.get("/test-redis-hash")
async def test_redis_hash():
    event_data={
        "title":"Python Workshop",
        "location":"Noida",
        "price":"499",
        "available_seats":"100"
    }
    await set_hash(
        "eventhub:v1:event:101",
        event_data
    )
    cached_event=await get_hash(
        "eventhub:v1:event:101"
    )
    await update_hash_field(
        "eventhub:v1:event:101",
        "price",
        "599"
    )
    update_event=await get_hash(
        "eventhub:v1:event:101"
    )
    return {
        "original_data":cached_event,
        "update_data":update_event
    }
    
    
    
    
    
    
    
@app.post("/test-redis-queue")
async def test_redis_queue():
    email_task={
        "email":"user@example.com",
        "subject":"Booking Confirmation",
        "message":"Your event booking is successful ."
    }
    result=await add_to_queue(
        "eventhub:v1:email:queue",
        email_task
   
    )
    if not result :
        raise HTTPException(
            status_code=503,
            detail="Unable to add email task to queue"
        )
    return {
            "message":"Email task added successfully "
        }
    
    
@app.get("/test-redis-worker")
async def test_redis_worker():
    email_task=await get_from_queue(
        "eventhub:v1:email:queue"
    )    
    if email_task is None:
        return {
            "message":"No tasks available"
        }
    return{
        "message":"Task recieved by worker ",
        "task":email_task
    }    
 
 
@app.get("/test-redis-set")
async def test_redis_set():

    attendees_key = "eventhub:v1:event:101:attendees"

    # Add users
    await add_to_set(attendees_key, "user1")
    await add_to_set(attendees_key, "user2")
    await add_to_set(attendees_key, "user3")

    # Try adding duplicate user
    duplicate_user = await add_to_set(
        attendees_key,
        "user1"
    )

    # Check user
    user_exists = await check_set_member(
        attendees_key,
        "user1"
    )

    # Count attendees
    total_attendees = await count_set_members(
        attendees_key
    )

    return {
        "duplicate_user_added": duplicate_user,
        "user1_exists": user_exists,
        "total_attendees": total_attendees
    }
    
@app.get("/test-redis-sorted-set")
async def test_redis_sorted_set():
    ranking_key = "eventhub:v1:popular-events"
    await add_to_sorted_set(ranking_key,"101",150)
    await add_to_sorted_set(ranking_key, "102", 250)
    await add_to_sorted_set(ranking_key, "103", 100)
    
    await increase_sorted_set_score(
           ranking_key,101,10
    )
    top_events=await get_top_ranked_members(
        ranking_key,
        limit=10
    )
    return {
        "top_events":top_events
    }