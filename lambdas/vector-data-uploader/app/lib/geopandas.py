import os
import logging
import geopandas as gpd
from sqlalchemy import engine
from sqlalchemy.dialects.postgresql import JSONB
from pathlib import Path

from .exceptions import InvalidCRSException
from app.events.events import VectorDataUploaderDetail

# TODO: Make this configurable
TABLE_NAME = 'feature'
SCHEMA_NAME = 'postgis'
TARGET_CRS = 'EPSG:3857'

logger = logging.getLogger("VectorDataUploader")
logger.setLevel(logging.INFO)

def find_shapefile(directory: Path) -> str | None:
    """
    Finds the shapefile in the specified directory.

    Parameters:
    - directory (str): The path to the directory to search for the shapefile.

    Returns:
    - str: The path to the shapefile.
    """
    logger.info(f"Searching for shapefile in {directory}")
    for root, _, files in os.walk(directory):
        for file in files:
            if file.endswith(".shp"):
                return os.path.join(root, file)

    return None

def get_gdf(path: str) -> gpd.GeoDataFrame:
    """
    Reads the shapefile at the specified path and returns a GeoDataFrame.

    Parameters:
    - path (Path): The path to the shapefile.

    Returns:
    - gpd.GeoDataFrame: The GeoDataFrame representing the shapefile.
    """
    read_gdf = gpd.read_file(path)
    if read_gdf.crs is None:
        raise InvalidCRSException("CRS is missing from the shapefile.")

    transformed_gdf = gpd.GeoDataFrame()

    gdf_copy = read_gdf.copy()
    gdf_copy.drop(columns=['geometry'], inplace=True)

    transformed_gdf['metadata'] = gdf_copy.apply(lambda row: row.to_json(), axis=1)
    transformed_gdf.set_geometry(read_gdf['geometry'], inplace=True)

    return transformed_gdf

def write_to_postgis(gdf: gpd.GeoDataFrame, event: VectorDataUploaderDetail, engine: engine.Engine):
    """
    Writes the GeoDataFrame to a PostGIS table.

    Parameters:
    - gdf (gpd.GeoDataFrame): The GeoDataFrame to write to the table.
    - table_name (str): The name of the table to write to.
    - connection_string (str): The connection string to the PostGIS database.
    """

    gdf['workspace_id'] = event.workspace_id
    gdf['property_id'] = event.property_id
    gdf['geospatial_dataset_id'] = event.geospatial_dataset_id

    """
    Always convert the GeoDataFrame to the target CRS before writing to PostGIS.
    """
    gdf.to_crs(TARGET_CRS, inplace=True)

    try:
        gdf.to_postgis(TABLE_NAME, engine, schema=SCHEMA_NAME, if_exists="append", index=False, dtype={"metadata": JSONB})
    except ValueError as e:
        logger.error(f"ValueError: {str(e)}")
        # Log the first few rows of the GeoDataFrame
        logger.info(gdf.columns)
        logger.info(gdf.dtypes)
        logger.info(gdf.head())
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
