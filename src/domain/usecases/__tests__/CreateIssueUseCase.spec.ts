import { anything, capture, instance, mock, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { SectionRunParameters } from "$/domain/entities/QualityAnalysisSection";
import {
    aStep,
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { CreateIssueUseCase } from "$/domain/usecases/CreateIssueUseCase";

let analysisRepository: QualityAnalysisRepository;
let issueRepository: IssueRepository;

describe("CreateIssueUseCase", () => {
    it("keeps the parameters of the step where the issue is created", async () => {
        givenAReportWithOutliersRunWith({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });

        await createIssueIn("outliers");

        expect(savedOutliersParameters()).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });

    it("keeps the Outliers parameters when the issue is created in another step", async () => {
        givenAReportWithOutliersRunWith({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });

        await createIssueIn("manualIssues");

        expect(savedOutliersParameters()).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });
});

/* Every test starts from new doubles */
function givenAReportWithOutliersRunWith(runParameters: SectionRunParameters) {
    const report = createReport({
        sections: [anOutliersStepRunWith(runParameters), aStep("manualIssues")],
    });

    analysisRepository = mock<QualityAnalysisRepository>();
    when(analysisRepository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(analysisRepository.save(anything(), anything())).thenReturn(Future.success(undefined));

    issueRepository = mock<IssueRepository>();
    when(issueRepository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );
    when(issueRepository.create(anything(), anything(), anything())).thenReturn(
        Future.success(undefined)
    );
}

async function createIssueIn(sectionId: string) {
    const useCase = new CreateIssueUseCase(instance(analysisRepository), instance(issueRepository));

    await useCase
        .execute({
            qualityAnalysisId: "report1",
            sectionId: sectionId,
            metadata: createMetadata(),
            issues: [
                {
                    categoryOptionComboId: undefined,
                    countryId: undefined,
                    dataElementId: undefined,
                    period: "2025",
                    description: "Checked by hand",
                },
            ],
        })
        .toPromise();
}

function savedOutliersParameters() {
    const [reports] = capture(analysisRepository.save).last();
    return reports[0]?.sections.find(step => step.id === "outliers")?.runParameters;
}
