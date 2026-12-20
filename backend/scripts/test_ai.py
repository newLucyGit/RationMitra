from app.schemas.ai import AnalysisStage
from app.services.ai_service import analyze_application


result = analyze_application(
    stage=AnalysisStage.INITIAL_REVIEW,
    application_data={
        "applicant_name": "Suresh Patil",
        "application_type": "NEW_RATION_CARD",
        "district": "Pune",
        "taluka": "Haveli",
        "village": "Wagholi",
    },
    document_data=[
        {
            "document_type": "IDENTITY_PROOF",
            "original_filename": "synthetic_identity.pdf",
        }
    ],
)

print(result.model_dump_json(indent=2))