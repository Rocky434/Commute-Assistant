from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    cors_origins: list[str] = [
        "http://localhost:5173",
        "https://localhost",       # Android Capacitor (androidScheme=https)
        "capacitor://localhost",   # iOS Capacitor
    ]
    tdx_client_id: str = ""
    tdx_client_secret: str = ""

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
