import httpx
import asyncio

BASE_URL= "http://127.0.0.1:8000"

TOKEN="TOKEN TO BE PASTED HERRE "
EVENT_ID=1
async def book_event(client,request_number):
    headers={"Authorization":f"Bearer{TOKEN}"}
    payload={
        'quantity':1
    }
    response=await client.post(f'{BASE_URL}/events/{EVENT_ID}/bookings',json=payload,headers=headers)

    print(
        f'Request{request_number}|'
        f'Status:{response.status_code}|'
        f'Response:{response.text}'
    )
async def main():
    async with httpx.AsyncClient()as client:
        tasks=[]
        for i in range(1,6):
            tasks.append(book_event(client,i)) 

            await asyncio.gather(*tasks)  
asyncio.run(main())            