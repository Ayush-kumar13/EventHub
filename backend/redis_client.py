import redis.asyncio as redis
import json
import logging
from redis.exceptions import RedisError
logger=logging.getLogger(__name__)

redis_client=redis.Redis(
    host="localhost",
    port=6379,
    decode_responses=True

)

async def test_redis_connection():
    try:
        response=await redis_client.ping()
        print("Redis connected sucessfully !")
    except Exception as error:
        print("Redis connection failed:",error)    

async def set_cache(key,json_data,expiration_time=300):
    try:
        json_data=json.dumps(json_data,default=str) 
        await redis_client.set(
        key,json_data,ex=expiration_time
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
        match="events:list:*"):
            await redis_client.delete(cache_key)
            print ("Event list cache invalidate successfully !")  
    except RedisError as error:
        logger.warning("REDIS invalidation failed:%s",error)

    