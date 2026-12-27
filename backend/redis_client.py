import redis.asyncio as redis
import json
import logging
import os
from redis.exceptions import RedisError
from dotenv import load_dotenv
import uuid
load_dotenv()

logger=logging.getLogger(__name__)
REDIS_HOST=os.getenv("REDIS_HOST","localhost")
REDIS_PORT=int(os.getenv("REDIS_PORT",6379))
REDIS_MAX_CONNECTIONS=int(os.getenv("REDIS_MAX_CONNECTIONS",50))
REDIS_PASSWORD=os.getenv("REDIS_PASSWORD")or None

redis_pool=redis.ConnectionPool(
    host=REDIS_HOST,
    port=REDIS_PORT,
    password=REDIS_PASSWORD,
    decode_responses=True,
    max_connections=REDIS_MAX_CONNECTIONS

)
redis_client=redis.Redis(
    connection_pool=redis_pool
)


RATE_LIMIT_SCRIPT="""
local current_requests= redis.call("INCR",KEYS[1])
if current_requests==1 then
current_requests=redis.call("EXPIRE",KEYS[1],ARGV[1])
end
local remaining_time=redis.call("TTL",KEYS[1])
return{ current_requests,remaining_time}

"""


async def test_redis_connection():
    try:
        response=await redis_client.ping()
        print("Redis connected sucessfully !")
    except RedisError as error:
        print("Redis connection failed:",error)    

async def set_cache(key,json_data,expiration_time=300):
    try:
        json_data=json.dumps(json_data,default=str) 
        await redis_client.set(
        key,json_data,ex=expiration_time,
    )
    except RedisError as error:
        logger.warning("REDIS SET failed:%s",error) 


async def get_cache(key):  
    try:
        cached_data=await redis_client.get(key)  
        if cached_data is None:
            return None
        return json.loads(cached_data)

    except RedisError as error:
        logger.warning("REDIS GET failed:%s",error)
        return None

        




async def delete_cache(key):
    try:
        await redis_client.delete(key)
    except RedisError as error:
        logger.warning("REDIS DELETE failed:%s",error)  


async def invalidate_event_list_cache():  
    try:
        async for cache_key in redis_client.scan_iter(
        match="eventhub:v1:events:list:*"):
            await redis_client.delete(cache_key)
            print ("Event list cache invalidate successfully !")  
    except RedisError as error:
        logger.warning("REDIS invalidation failed:%s",error)

    


async def aquire_lock(lock_key,expiration_time=10):
    lock_token=str(uuid.uuid4())
    try:
        lock_aquired=await redis_client.set(
            lock_key,
            lock_token,
            nx=True,
            ex=expiration_time
        )
        if lock_aquired:
            return lock_token   
        return None
    except RedisError as error:
        logger.warning("Redis lock failed :%s",error)
        return None



async def release_lock(lock_key,lock_token):
    release_script="""
    if redis.call("GET",KEYS[1])==ARGV[1]then
    return redis.call("DEL",KEYS[1])
    else
    return 0
    end
    """
    try:
        await redis_client.eval(release_script,1,lock_key,lock_token
                                )
    except RedisError as error:
        logger.warning("Redis lock release failed:%s",error)    
        
        
        
        
        
async def get_cache_statistics ():
    try:
        redis_info=await redis_client.info("stats")
       
        cache_hits =redis_info.get("keyspace_hits",0)
       
        cache_misses=redis_info.get("keyspace_misses",0)
       
        total_requests=cache_hits+cache_misses
       
        if total_requests==0:
           hit_ratio=0         
        else:
           hit_ratio=(
               cache_hits/total_requests
           )*100
        return {

            "cache_hits": cache_hits,

            "cache_misses": cache_misses,

            "total_requests": total_requests,

            "cache_hit_ratio": round(hit_ratio, 2)

        }

    except RedisError as error:

        logger.warning(

            "Unable to fetch Redis statistics: %s",

            error

        )

        return None
    
async def check_rate_limit(key,limit,window_seconds):
    try:
        result =await redis_client.eval(
            RATE_LIMIT_SCRIPT,
            1,key,
            window_seconds
        )
        current_requests=int(result[0])
        remaining_time=int(result[1])
        
        if current_requests > limit:
            return{
                "allowed":False,
                "retry_after":max(0,remaining_time)
            }
        return{
            "allowed":True,
            "remaining":limit-current_requests,
            "retry_after":0
        } 
    except RedisError as error:
        logger.warning("Redis Rate Limiting failed:%s",error)
        raise       



async def set_hash(key,data):
    try:
        await redis_client.hset(key,mapping=data)
        return True
    except RedisError as error:
        logger.error("Redis Hash SET failed:%s",error)
        return False

async def get_hash(key):
    try:
        hash_data=await redis_client.hgetall(key)
        if not hash_data:
            return None
        return hash_data
    except RedisError as error:
        logger.error("Redis Hash GET Failed %s",error)
 
 
async def update_hash_field(key,field,value):
    try:
        await redis_client.hset(key,field,value)
        return True
    except RedisError as error:
        logger.error("Redis Hash UPDATE failed:%s",error)
        return False





async def add_to_queue(queue_name,task_data):
    try:
        json_data=json.dumps(task_data ,default=str)
        await redis_client.lpush(queue_name,json_data)
        return True
    except RedisError as error:
        logger.error("Redis queue push failed:%s",error)
        return False

async def get_from_queue(queue_name):
    try:
        task_data=await redis_client.brpop(
            queue_name,timeout=5
        )
        if task_data is None:
            return None
        return json.loads(task_data[1])
    except RedisError as error:
        logger.error("Redis queue pop failed : %s",error)
        return None
    
    
    
    
  
    
async def add_to_set(key,data):
    try:
        result =await redis_client.sadd(
            key,data
        )
        return result==1
    except RedisError as error:
        logger.warning("Redis SET ADD failed %s ",error)
        return False




async def check_set_member(key,value):
    try:
        result=await redis_client.sismember(
            key,value
        )
        if result is not None:
            return result       
    except RedisError as error:
        logger.error("Redis Failed check_set_member:%s",error)        
        
        
async def remove_from_set(key,value)   :
    try:
        result=await redis_client.srem(key,value)
        return result==1
    except RedisError as error:
        logger.error("Redis SET REMOVE failed:%s",error)
        return False     


async def count_set_members(key):
    try:
        result=await redis_client.scard(key)
        return result
    except RedisError as error:
        logger.error("Redis SET COUNT failed :%s",error)
        return None
    
 
async def add_to_sorted_set(key,member,score):
    try:
        await redis_client.zadd(
            key,{member:score}
        )
        return True   
    except RedisError as error:
        logger.error("Sorted set ADD failed:%s",error)
        return False

async def increase_sorted_set_score(key,member,amount):
    try:
        result=await redis_client.zincrby(
            key,amount,member
        )
        return result
    except RedisError as error:
        logger.error("Sorted set INCREMENT failed: %s",error)
        return None
    
async def get_top_ranked_members(key,limit=10):
    try:
        result=await redis_client.zrevrange(
            key,0,limit-1,withscores=True
        )
        ranked_members=[]
        rank=1
        for member,score in result:
            ranked_members.append({
                "rank":rank,
                "event_id":member,
                "score":score
            })
            rank+=1
        return ranked_members
    except RedisError as error:
        logger.error("Sorted Set GET failed: %s", error)
        return None       
    
async def increase_sorted_set_score(key,member,amount):    
    try:
        result=await redis_client.zincrby(
            key,amount,member
        )
        return result
    except RedisError as error:
        logger.error("Sorted Set INCREMENT failed:%s",error)
        return None