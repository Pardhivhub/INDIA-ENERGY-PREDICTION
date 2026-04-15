from django.db import models

class Region(models.Model):
    name = models.CharField(max_length=100)
    full_name = models.CharField(max_length=200)
    latitude = models.FloatField()
    longitude = models.FloatField()
    base_mw = models.IntegerField()

    def __str__(self):
        return self.name

class DemandRecord(models.Model):
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name='demand_records')
    date = models.DateTimeField()
    demand = models.IntegerField()
    temperature = models.FloatField()

    class Meta:
        ordering = ['-date']

class ForecastResult(models.Model):
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name='forecasts')
    date = models.DateTimeField()
    predicted_demand = models.IntegerField()
    est_temperature = models.FloatField()
    model_name = models.CharField(max_length=100, default='Gradient Boosting')

    class Meta:
        ordering = ['date']
