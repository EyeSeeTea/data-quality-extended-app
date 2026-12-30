import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { MetadataItem } from "$/domain/entities/MetadataItem";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import { aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { Id } from "$/domain/entities/Ref";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { OutlierRepository } from "$/domain/repositories/OutlierRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { RunOutlierUseCase } from "$/domain/usecases/RunOutlierUseCase";

describe("RunOutlierUseCase", () => {
    it("analyses only the data elements of the selected sections", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg", "measles"],
            nutrition: ["weight"],
            malaria: ["bednets"],
        });
        const { useCase, outlierRepository } = givenAReport({
            selected: ["immunization", "nutrition"],
        });

        await whenRunningOutliers(useCase, metadata);

        expect(analysedDataElements(outlierRepository)).toEqual(["bcg", "measles", "weight"]);
    });

    it("leaves out the selected sections that belong to another dataset", async () => {
        const metadata = givenADataSetWithSections(
            { immunization: ["bcg"] },
            { anotherDataSet: { artCohort: ["onTreatment"] } }
        );
        const { useCase, outlierRepository } = givenAReport({
            selected: ["immunization", "artCohort"],
        });

        await whenRunningOutliers(useCase, metadata);

        expect(analysedDataElements(outlierRepository)).toEqual(["bcg"]);
    });

    it("analyses once a data element that is in several selected sections", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg", "weight"],
            nutrition: ["weight"],
        });
        const { useCase, outlierRepository } = givenAReport({
            selected: ["immunization", "nutrition"],
        });

        await whenRunningOutliers(useCase, metadata);

        expect(analysedDataElements(outlierRepository)).toEqual(["bcg", "weight"]);
    });

    it("leaves out the data elements that are not numeric", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg", textual("remarks")],
        });
        const { useCase, outlierRepository } = givenAReport({ selected: ["immunization"] });

        await whenRunningOutliers(useCase, metadata);

        expect(analysedDataElements(outlierRepository)).toEqual(["bcg"]);
    });

    it("does not restrict the data elements when no section is selected", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg", "measles"],
            nutrition: ["weight"],
        });
        const { useCase, outlierRepository } = givenAReport({ selected: [] });

        await whenRunningOutliers(useCase, metadata);

        expect(analysedDataElements(outlierRepository)).toBeUndefined();
    });

    it("fails without analysing anything if the selected sections have no numeric data elements", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg", "measles"],
            comments: [textual("remarks")],
        });
        const { useCase, outlierRepository } = givenAReport({ selected: ["comments"] });

        const result = whenRunningOutliers(useCase, metadata);

        await expect(result).rejects.toThrow(noNumericDataElements);
        expectNothingAnalysed(outlierRepository);
    });

    it("fails without analysing anything if none of the selected sections exists", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg", "measles"],
        });
        const { useCase, outlierRepository } = givenAReport({ selected: ["removedSection"] });

        const result = whenRunningOutliers(useCase, metadata);

        await expect(result).rejects.toThrow(noNumericDataElements);
        expectNothingAnalysed(outlierRepository);
    });

    it("keeps the selected sections and records the step status when it is run", async () => {
        const metadata = givenADataSetWithSections({
            immunization: ["bcg"],
            nutrition: ["weight"],
        });
        const { useCase, analysisRepository } = givenAReport({
            selected: ["immunization"],
            steps: [aStep("outliers"), aStep("validation")],
        });

        await whenRunningOutliers(useCase, metadata);

        const saved = savedReport(analysisRepository);
        expect(saved.dataSetSections).toEqual(["immunization"]);
        expect(stepStatuses(saved)).toEqual({ outliers: "success", validation: "pending" });
    });

    it("records the algorithm and threshold of a successful run in its step", async () => {
        const metadata = givenADataSetWithSections({ immunization: ["bcg"] });
        const { useCase, analysisRepository } = givenAReport({
            selected: [],
            steps: [aStep("outliers")],
        });

        await whenRunningOutliers(useCase, metadata, {
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });

        const saved = savedReport(analysisRepository);
        expect(saved.sections[0]?.runParameters).toEqual({
            type: "OUTLIERS",
            algorithm: "MOD_Z_SCORE",
            threshold: "2",
        });
    });

    it("saves nothing when the run fails", async () => {
        const metadata = givenADataSetWithSections({ immunization: ["bcg"] });
        const { useCase, analysisRepository } = givenAReport({
            selected: [],
            steps: [aStep("outliers")],
            analysisError: "Analytics is not available",
        });

        const result = whenRunningOutliers(useCase, metadata);

        await expect(result).rejects.toThrow("Analytics is not available");
        expectNothingSaved(analysisRepository);
    });
});

const noNumericDataElements = "The selected dataset sections have no numeric data elements";

type TestDataElement = Id | { id: Id; isNumeric: false };

function textual(id: Id): TestDataElement {
    return { id, isNumeric: false };
}

type TestSections = Record<Id, TestDataElement[]>;

function givenADataSetWithSections(
    dataElementsBySection: TestSections,
    options: { anotherDataSet?: TestSections } = {}
): MetadataItem {
    return {
        ...createMetadata(),
        /* The report's dataset is not the first one, so the sections must be looked up by it */
        dataSets: [
            {
                id: "artSummary",
                name: "ART Summary",
                code: "ART",
                sections: buildSections(options.anotherDataSet ?? {}),
            },
            {
                id: "childHealth",
                name: "Child Health",
                code: "CH",
                sections: buildSections(dataElementsBySection),
            },
        ],
    };
}

function buildSections(dataElementsBySection: TestSections) {
    return Object.entries(dataElementsBySection).map(([sectionId, dataElements]) => ({
        id: sectionId,
        name: sectionId,
        dataElements: dataElements.map(dataElement =>
            typeof dataElement === "string" ? { id: dataElement, isNumeric: true } : dataElement
        ),
    }));
}

function givenAReport(options: {
    selected: Id[];
    steps?: QualityAnalysisSection[];
    analysisError?: string;
}) {
    const analysisRepository = mock<QualityAnalysisRepository>();
    when(analysisRepository.getById(anything(), anything())).thenReturn(
        Future.success(
            createReport({ dataSetSections: options.selected, sections: options.steps ?? [] })
        )
    );
    when(analysisRepository.save(anything(), anything())).thenReturn(Future.success(undefined));

    const issueRepository = mock<IssueRepository>();
    when(issueRepository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );

    const outlierRepository = mock<OutlierRepository>();
    when(outlierRepository.export(anything())).thenReturn(
        options.analysisError ? Future.error(new Error(options.analysisError)) : Future.success([])
    );

    const useCase = new RunOutlierUseCase(
        instance(outlierRepository),
        instance(analysisRepository),
        instance(issueRepository)
    );

    return { useCase, outlierRepository, analysisRepository };
}

function whenRunningOutliers(
    useCase: RunOutlierUseCase,
    metadata: MetadataItem,
    parameters = { algorithm: "Z_SCORE", threshold: "3" }
) {
    return useCase
        .execute({
            qualityAnalysisId: "report1",
            ...parameters,
            sectionId: "outliers",
            metadata: metadata,
        })
        .toPromise();
}

function expectNothingAnalysed(outlierRepository: OutlierRepository) {
    verify(outlierRepository.export(anything())).never();
}

function expectNothingSaved(analysisRepository: QualityAnalysisRepository) {
    verify(analysisRepository.save(anything(), anything())).never();
}

function savedReport(analysisRepository: QualityAnalysisRepository) {
    const [reports] = capture(analysisRepository.save).last();
    const [report] = reports;
    if (!report) throw new Error("No report was saved");
    return report;
}

function stepStatuses(report: QualityAnalysis) {
    return Object.fromEntries(report.sections.map(step => [step.id, step.status]));
}

function analysedDataElements(outlierRepository: OutlierRepository) {
    const [options] = capture(outlierRepository.export).last();
    return options.dataElementIds;
}
