from django.urls import path
from . import views

urlpatterns = [
    path("plants/",                views.get_plants,       name="plants"),
    path("panels/",                views.get_panels,       name="panels"),
    path("panels/<int:panel_id>/", views.get_panel_detail, name="panel-detail"),
    path("summary/",               views.get_summary,      name="summary"),
    path("analyze/",               views.run_analysis,     name="analyze"),
]