from pydantic import BaseModel, EmailStr, Field


class UserCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=12)
    roles: list[str] = Field(min_length=1)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    is_active: bool
    roles: list[str]


class UserStatusUpdate(BaseModel):
    is_active: bool