from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.dependencies import get_client
from app.services import youbike as youbike_service

router = APIRouter(prefix="/api/youbike", tags=["youbike"])


class StationOut(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    bikes: int
    slots: int
    total: int


@router.get("", response_model=list[StationOut])
async def list_stations(
    lat: float | None = Query(None),
    lng: float | None = Query(None),
    client=Depends(get_client),
):
    try:
        stations = await youbike_service.get_stations(client, lat, lng)
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="YouBike data temporarily unavailable",
        )
    return stations


@router.get("/nearby", response_model=list[StationOut])
async def nearby_stations(
    lat: float = Query(...),
    lng: float = Query(...),
    radius: float = Query(500),
    client=Depends(get_client),
):
    try:
        stations = await youbike_service.get_stations(client, lat, lng, radius_m=radius)
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="YouBike data temporarily unavailable",
        )
    return stations
