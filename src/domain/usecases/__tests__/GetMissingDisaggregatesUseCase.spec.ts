import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { aModule, aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { DataValueRepository } from "$/domain/repositories/DataValueRepository";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { ModuleRepository } from "$/domain/repositories/ModuleRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { GetMissingDisaggregatesUseCase } from "$/domain/usecases/GetMissingDisaggregatesUseCase";

let analysisRepository: QualityAnalysisRepository;
let moduleRepository: ModuleRepository;
let dataValueRepository: DataValueRepository;
let issueRepository: IssueRepository;

describe("GetMissingDisaggregatesUseCase", () => {
    it("records the disaggregations of a successful run in its step", async () => {
        givenAReportWithoutMissingValues();

        await runDisaggregates({ disaggregations: ["sex", "age"] });

        expect(savedDisaggregatesStep()?.runParameters).toEqual({
            type: "DISAGGREGATES",
            disaggregationIds: ["sex", "age"],
        });
    });

    it("records nothing when the run fails", async () => {
        givenAReportWhoseValuesCannotBeRead("Server error");

        await expect(runDisaggregates({ disaggregations: ["sex"] })).rejects.toThrow(
            "Server error"
        );

        verify(analysisRepository.save(anything(), anything())).never();
    });
});

/* Every test starts from new doubles */
function givenAReportWithoutMissingValues() {
    const report = createReport({
        countriesAnalysis: ["spain"],
        sections: [aStep("disaggregates")],
    });

    analysisRepository = mock<QualityAnalysisRepository>();
    when(analysisRepository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(analysisRepository.save(anything(), anything())).thenReturn(Future.success(undefined));

    moduleRepository = mock<ModuleRepository>();
    when(moduleRepository.getByIds(anything())).thenReturn(
        Future.success([aModule("childHealth")])
    );

    dataValueRepository = mock<DataValueRepository>();
    when(dataValueRepository.get(anything())).thenReturn(Future.success([]));

    issueRepository = mock<IssueRepository>();
    when(issueRepository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );
}

function givenAReportWhoseValuesCannotBeRead(message: string) {
    givenAReportWithoutMissingValues();
    when(dataValueRepository.get(anything())).thenReturn(Future.error(new Error(message)));
}

async function runDisaggregates(options: { disaggregations: string[] }) {
    const useCase = new GetMissingDisaggregatesUseCase(
        instance(analysisRepository),
        instance(moduleRepository),
        instance(dataValueRepository),
        instance(issueRepository)
    );

    await useCase
        .execute({
            analysisId: "report1",
            disaggregationsIds: options.disaggregations,
            sectionId: "disaggregates",
            metadata: createMetadata(),
            sectionDisaggregations: [],
        })
        .toPromise();
}

function savedDisaggregatesStep() {
    const [reports] = capture(analysisRepository.save).last();
    return reports[0]?.sections.find(step => step.id === "disaggregates");
}
