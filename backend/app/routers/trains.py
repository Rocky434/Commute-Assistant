from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from app.dependencies import get_client
from app.services import trains as trains_service

router = APIRouter(prefix="/api/trains", tags=["trains"])


class TrainServiceOut(BaseModel):
    train_no: str
    departure: str
    arrival: str
    delay_min: int


class TrainStationOut(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    county: str = ""


@router.get("", response_model=list[TrainServiceOut])
async def list_trains(
    from_: str = Query(..., alias="from"),
    to: str = Query(...),
    client=Depends(get_client),
):
    try:
        services = await trains_service.get_train_services(client, from_, to)
    except Exception:
        raise HTTPException(status_code=503, detail="Train data temporarily unavailable")
    return services


@router.get("/nearest", response_model=TrainStationOut)
async def nearest_station(
    lat: float = Query(...),
    lng: float = Query(...),
    client=Depends(get_client),
):
    try:
        station = await trains_service.get_nearest_station(client, lat, lng)
    except Exception:
        raise HTTPException(status_code=503, detail="Station data temporarily unavailable")
    return station


@router.get("/stations", response_model=list[TrainStationOut])
async def all_stations(client=Depends(get_client)):
    """Full station list for autocomplete."""
    try:
        stations = await trains_service.get_all_stations(client)
    except Exception:
        raise HTTPException(status_code=503, detail="Station data temporarily unavailable")
    return stations


class CountyOut(BaseModel):
    name: str
    count: int


@router.get("/counties", response_model=list[CountyOut])
async def list_counties(client=Depends(get_client)):
    """Counties with station counts, ordered north to south."""
    try:
        return await trains_service.get_counties(client)
    except Exception:
        raise HTTPException(status_code=503, detail="Station data temporarily unavailable")


@router.get("/counties/{county}/stations", response_model=list[TrainStationOut])
async def stations_by_county(county: str, client=Depends(get_client)):
    """Stations in a specific county."""
    try:
        return await trains_service.get_stations_by_county(client, county)
    except Exception:
        raise HTTPException(status_code=503, detail="Station data temporarily unavailable")


class StationTrainOut(BaseModel):
    train_no: str
    departure: str
    destination: str
    delay_min: int


@router.get("/station/{station_id}", response_model=list[StationTrainOut])
async def station_timetable(station_id: str, client=Depends(get_client)):
    """All upcoming trains stopping at station_id today."""
    try:
        services = await trains_service.get_station_timetable(client, station_id)
    except Exception:
        raise HTTPException(status_code=503, detail="Timetable temporarily unavailable")
    return services
