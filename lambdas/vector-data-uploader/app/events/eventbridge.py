from pydantic import BaseModel, Field
from .events import VectorDataUploaderDetail

class EventBridgeEvent(BaseModel):
    version: str
    id: str
    detail_type: str = Field(alias='detail-type')
    source: str
    account: str
    time: str
    region: str
    resources: list
    detail: VectorDataUploaderDetail
