import logging
from contextlib import asynccontextmanager, suppress
import asyncio

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import bus as bus_router
from app.routers import trains as trains_router
from app.routers import weather as weather_router
from app.routers import youbike as youbike_router

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    client = httpx.AsyncClient()
    app.state.client = client

    from app.poller import start_polling
    polling_tasks = await start_polling(client)

    yield

    for task in polling_tasks:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task

    await client.aclose()


app = FastAPI(title="Commute Assistant API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(youbike_router.router)
app.include_router(trains_router.router)
app.include_router(bus_router.router)
app.include_router(weather_router.router)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
