import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { QualityAnalysisIssue } from "$/domain/entities/QualityAnalysisIssue";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import {
    aModule,
    aStep,
    createReport,
    anOutliersStepRunWith,
} from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { SequentialRepository } from "$/domain/repositories/SequentialRepository";
import { RerunQualityAnalysisUseCase } from "$/domain/usecases/RerunQualityAnalysisUseCase";

let repository: QualityAnalysisRepository;
let sequentialRepository: SequentialRepository;

describe("RerunQualityAnalysisUseCase", () => {
    it("saves a new report with the same configuration and dataset sections", async () => {
        const original = createReport({
            module: aModule("childHealth"),
            startDate: "2024",
            endDate: "2025",
            countriesAnalysis: ["spain"],
            dataSetSections: ["immunization"],
        });
        givenASavedReport(original);

        const { copy } = await runAgain(original);

        expect(copy).toMatchObject({
            module: aModule("childHealth"),
            startDate: "2024",
            endDate: "2025",
            countriesAnalysis: ["spain"],
            dataSetSections: ["immunization"],
        });
    });

    it("returns the identifier of the new report", async () => {
        const original = createReport({ id: "original" });
        givenASavedReport(original);

        const { newId, copy } = await runAgain(original);

        expect(newId).toEqual(copy.id);
        expect(newId).not.toEqual("original");
    });

    it("gives the new report the next issue number prefix", async () => {
        const original = createReport({ sequential: { value: "DQ-1" } });
        givenASavedReport(original, { nextSequential: "7" });

        const { copy } = await runAgain(original);

        expect(copy.sequential).toEqual({ value: "DQ-7" });
    });

    it("leaves the new report in progress, with every step pending and no issues", async () => {
        const original = createReport({
            status: "Completed",
            lastModification: "2026-01-15T10:00:00.000Z",
            sections: [givenAStepWithAnIssue("outliers"), aStep("validation", "success")],
        });
        givenASavedReport(original);

        const { copy } = await runAgain(original);

        expect(copy.status).toEqual("In Progress");
        expect(copy.lastModification).toEqual("");
        expect(copy.sections).toMatchObject([
            { id: "outliers", status: "pending", issues: [] },
            { id: "validation", status: "pending", issues: [] },
        ]);
    });

    it("keeps the parameters of each step in the new report", async () => {
        const original = createReport({
            sections: [
                anOutliersStepRunWith({
                    type: "OUTLIERS",
                    algorithm: "MOD_Z_SCORE",
                    threshold: "2",
                }),
            ],
        });
        givenASavedReport(original);

        const { copy } = await runAgain(original);

        expect(copy.sections[0]?.runParameters).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });

    it("does not save the original report", async () => {
        const original = createReport({ id: "original" });
        givenASavedReport(original);

        await runAgain(original);

        expect(idsOfTheOnlySave()).not.toContain("original");
    });
});

function givenAStepWithAnIssue(id: string): QualityAnalysisSection {
    const issue = QualityAnalysisIssue.create({
        id: "issue1",
        number: "DQ-1-S01-I1",
        azureUrl: "",
        period: "2025",
        country: undefined,
        dataElement: undefined,
        categoryOption: undefined,
        description: "",
        followUp: false,
        status: undefined,
        action: undefined,
        actionDescription: "",
        type: id,
        comments: "",
        contactEmails: "",
        correlative: "1",
    });

    return QualityAnalysisSection.create({
        ...aStep(id, "success_with_issues"),
        issues: [issue],
    });
}

/* Every test starts from new doubles */
function givenASavedReport(report: QualityAnalysis, options = { nextSequential: "2" }) {
    repository = mock<QualityAnalysisRepository>();
    when(repository.getById(report.id, anything())).thenReturn(Future.success(report));
    when(repository.save(anything(), anything())).thenReturn(Future.success(undefined));

    sequentialRepository = mock<SequentialRepository>();
    when(sequentialRepository.get(anything())).thenReturn(
        Future.success({ value: options.nextSequential })
    );
}

async function runAgain(original: QualityAnalysis) {
    const useCase = new RerunQualityAnalysisUseCase(
        instance(repository),
        instance(sequentialRepository)
    );

    const newId = await useCase
        .execute({ qualityAnalysisId: original.id, metadata: createMetadata() })
        .toPromise();

    const [reports] = capture(repository.save).last();
    return { newId, copy: reports[0] as QualityAnalysis };
}

/* Fails if the repository was asked to save more than once */
function idsOfTheOnlySave() {
    verify(repository.save(anything(), anything())).once();
    const [reports] = capture(repository.save).last();
    return reports.map(report => report.id);
}
