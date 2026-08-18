from django.core.management.base import BaseCommand
from grid_intelligence.ml.trainer import train_all_states

class Command(BaseCommand):
    help = 'Trains ML models for all configured states using the processed feature store'

    def handle(self, *args, **kwargs):
        self.stdout.write(self.style.NOTICE('Starting model training pipeline...'))
        
        results = train_all_states()
        
        self.stdout.write(self.style.SUCCESS('\nTraining Complete! Results:'))
        for state, metrics in results.items():
            self.stdout.write(f"  {state}: MAPE={metrics['MAPE']:.2f}%, MAE={metrics['MAE']:.2f}, R2={metrics['R2']:.4f}")
