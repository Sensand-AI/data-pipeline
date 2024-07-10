from pydantic import BaseModel

class VectorDataUploaderDetail(BaseModel):
  workspace_id: str
  property_id: str
  boundary_id: str
  bucket: str
  prefix: str

