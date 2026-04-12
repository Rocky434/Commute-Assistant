from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.dependencies import get_client
from app.services import weather as weather_service

router = APIRouter(prefix="/api/weather", tags=["weather"])


class HourlyOut(BaseModel):
    time: str
    temperature: float
    precip_prob: int


class WeatherOut(BaseModel):
    hours: list[HourlyOut]


@router.get("", response_model=WeatherOut)
async def get_weather(
    lat: float = Query(...),
    lng: float = Query(...),
    client=Depends(get_client),
):
    try:
        hours = await weather_service.get_weather(client, lat, lng)
    except Exception:
        raise HTTPException(status_code=503, detail="Weather data temporarily unavailable")
    return WeatherOut(hours=[HourlyOut(**h) for h in hours])
