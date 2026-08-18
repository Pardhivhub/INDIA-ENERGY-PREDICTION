from django.core.management.base import BaseCommand
import os
from django.conf import settings
from grid_intelligence.data.zenodo_fetcher import download_all_zenodo_data
from grid_intelligence.data.feature_store import build_feature_store

class Command(BaseCommand):
    help = 'Ingests historical electricity demand and weather data from Zenodo, then builds feature store'

    def handle(self, *args, **kwargs):
        self.stdout.write(self.style.NOTICE('Starting data ingestion from Zenodo...'))
        
        # Ensure directories exist
        raw_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'data', 'raw')
        processed_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'data', 'processed')
        
        os.makedirs(raw_dir, exist_ok=True)
        os.makedirs(processed_dir, exist_ok=True)
        
        # Download files
        download_all_zenodo_data(raw_dir)
        
        self.stdout.write(self.style.SUCCESS('Successfully downloaded data.'))
        self.stdout.write(self.style.NOTICE('Building feature store...'))
        
        try:
            build_feature_store()
            self.stdout.write(self.style.SUCCESS('Successfully built feature store.'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Error building feature store: {e}'))
