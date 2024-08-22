from pydantic import BaseModel

class VectorDataUploaderDetail(BaseModel):
  workspace_id: str
  property_id: str
  geospatial_dataset_id: str
  file_urls: list[str]

class GeospatialDataInjectedDetail(BaseModel):
  workspace_id: str
  property_id: str
  geospatial_dataset_id: str
