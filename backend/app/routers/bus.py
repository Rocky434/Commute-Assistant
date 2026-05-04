from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.dependencies import get_client
from app.services import bus as bus_service

router = APIRouter(prefix="/api/bus", tags=["bus"])


class CityOut(BaseModel):
    code: str
    name: str


class StationOut(BaseModel):
    station_id: str
    name: str
    lat: float
    lng: float


class EtaOut(BaseModel):
    estimate_sec: int | None = None
    stop_status: int
    route_name: str
    destination: str


@router.get("/cities", response_model=list[CityOut])
async def list_cities():
    return bus_service.get_cities()


def _check_city(city: str) -> None:
    if not bus_service.is_valid_city(city):
        raise HTTPException(status_code=400, detail=f"Unknown city: {city}")


@router.get("/stops", response_model=list[StationOut])
async def search_stops(
    city: str = Query(...),
    q: str = Query("", description="Substring of stop name"),
    limit: int = Query(50, le=200),
    client=Depends(get_client),
):
    _check_city(city)
    try:
        return await bus_service.search_stops(client, city, q, limit)
    except Exception:
        raise HTTPException(status_code=503, detail="Bus stop data temporarily unavailable")


@router.get("/stops/all", response_model=list[StationOut])
async def all_stops(
    city: str = Query(...),
    client=Depends(get_client),
):
    """Full stop list for a city — used by the map picker."""
    _check_city(city)
    try:
        return await bus_service.all_stops(client, city)
    except Exception:
        raise HTTPException(status_code=503, detail="Bus stop data temporarily unavailable")


@router.get("/stops/nearby", response_model=list[StationOut])
async def stops_nearby(
    city: str = Query(...),
    lat: float = Query(...),
    lng: float = Query(...),
    radius: float = Query(800),
    client=Depends(get_client),
):
    _check_city(city)
    try:
        return await bus_service.nearby_stops(client, city, lat, lng, radius)
    except Exception:
        raise HTTPException(status_code=503, detail="Bus stop data temporarily unavailable")


class RouteBetweenOut(BaseModel):
    route_uid: str
    route_name: str
    direction: int
    destination: str
    board_seq: int
    alight_seq: int
    stop_count: int
    estimate_sec: int | None = None
    stop_status: int


@router.get("/routes/between", response_model=list[RouteBetweenOut])
async def routes_between(
    city: str = Query(...),
    from_station: str = Query(..., alias="from"),
    to_station: str = Query(..., alias="to"),
    client=Depends(get_client),
):
    """Routes that visit `from` before `to` in the same direction."""
    _check_city(city)
    if from_station == to_station:
        raise HTTPException(status_code=400, detail="from and to must differ")
    try:
        return await bus_service.routes_between(client, city, from_station, to_station)
    except Exception:
        raise HTTPException(status_code=503, detail="Bus route data temporarily unavailable")


@router.get("/eta", response_model=EtaOut)
async def eta(
    city: str = Query(...),
    station_id: str = Query(..., alias="stationId"),
    route_uid: str = Query(..., alias="routeUid"),
    direction: int = Query(...),
    client=Depends(get_client),
):
    _check_city(city)
    try:
        result = await bus_service.get_eta(client, city, station_id, route_uid, direction)
    except Exception:
        raise HTTPException(status_code=503, detail="Bus ETA temporarily unavailable")
    if result is None:
        raise HTTPException(status_code=404, detail="Route not currently serving this stop")
    return EtaOut(
        estimate_sec=result["estimate_sec"],
        stop_status=result["stop_status"],
        route_name=result["route_name"],
        destination=result["destination"],
    )
