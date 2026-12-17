import redis.asyncio as redis
import json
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
    json_data=json.dumps(json_data,default=str) 
    await redis_client.set(
        key,json_data,ex=expiration_time
    ) 


async def get_cache(key):  
    cached_data=await redis_client.get(key)  
    if cached_data is None:
        return None    
    return json.loads(cached_data)




async def delete_cache(key):
    await redis_client.delete(key)


async def invalidate_event_list_cache():  
    async for cache_key in redis_client.scan_iter(
        match="events:list:*"):
        
        await redis_client.delete(cache_key)
    print ("Event list cache invalidate successfully !")  