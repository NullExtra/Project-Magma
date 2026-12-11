"""Skema Pydantic (PascalCase) untuk modul family_forum."""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

PostCategoryLiteral = Literal["safe", "missing", "need_help"]


class CreateForumPostRequest(BaseModel):
    client_temp_id: str = Field(..., min_length=3, max_length=100)
    category: Optional[PostCategoryLiteral] = None
    post_type: Optional[PostCategoryLiteral] = None
    reporter_name: str = Field(..., min_length=2, max_length=80)
    person_name: Optional[str] = Field(default=None, max_length=100)
    location_note: Optional[str] = Field(default=None, max_length=200)
    vulnerable_tags: Optional[List[str]] = None
    vulnerable_flags: Optional[List[str]] = None
    message: str = Field(..., min_length=3, max_length=600)
    contact_hint: Optional[str] = Field(default=None, max_length=120)
