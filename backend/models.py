from sqlalchemy import  Boolean,Column, Integer, String,DateTime,ForeignKey,Text,Float
from sqlalchemy.sql import func
from database import Base
from datetime import datetime
from sqlalchemy import CheckConstraint
class User(Base):
    __tablename__ = "users"
    id=Column(Integer,primary_key=True,index=True)

    name = Column(String(100), nullable=False)

    email = Column(String(150), nullable=False, unique=True, index=True)

    hashed_password = Column(String(250), nullable=False)

    role=Column(String,default="attendee",nullable=False)

    organizer_status=Column(String,default="not_applicable",nullable=False)
    
    is_active = Column(Boolean, default=True)


class Event(Base):
    __tablename__="events"
    __table_args__=(
        CheckConstraint(
            "available_seats>=0",name='check_availbale_seats_non_negative'
        ),CheckConstraint('available_seats<=total_seats',name='check_available_seats_not_exceeded_total'),
        CheckConstraint('total_seats>0',name='check_total_seats_positive'),
    )

    id=Column(Integer,primary_key=True,index=True)

    title=Column(String(150),nullable=False)

    description=Column(Text,nullable=False)

    location=Column(String(200),nullable=False)

    event_date=Column(DateTime(timezone=True),nullable=False)

    price=Column(Integer,nullable=False,default=0)

    total_seats=Column(Integer,nullable=False)

    available_seats=Column(Integer,nullable=False)

    organizer_id=Column(Integer,ForeignKey("users.id"),nullable=False)

    is_active=Column(Boolean,default=True,nullable=False)

    created_at=Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    

class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
         CheckConstraint(
            "quantity > 0",
            name="check_booking_quantity_positive"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    event_id = Column(
        Integer,
        ForeignKey("events.id"),
        nullable=False
    )
    quantity = Column(Integer, nullable=False)

    total_price = Column(Float, nullable=False)

    status = Column(
        String,
        default="confirmed",
        nullable=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )