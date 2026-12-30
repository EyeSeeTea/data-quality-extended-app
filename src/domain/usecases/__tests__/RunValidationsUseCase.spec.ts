import { anything, capture, instance, mock, verify, when } from "ts-mockito";
import { describe, expect, it } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { Future } from "$/domain/entities/generic/Future";
import { aStep, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { CountryRepository } from "$/domain/repositories/CountryRepository";
import { IssueRepository } from "$/domain/repositories/IssueRepository";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { ValidationRuleAnalysisRepository } from "$/domain/repositories/ValidationRuleAnalysisRepository";
import { ValidationRuleGroupRepository } from "$/domain/repositories/ValidationRuleGroupRepository";
import { RunValidationsUseCase } from "$/domain/usecases/RunValidationsUseCase";

let analysisRepository: QualityAnalysisRepository;
let issueRepository: IssueRepository;
let validationRuleAnalysisRepository: ValidationRuleAnalysisRepository;
let validationRuleGroupRepository: ValidationRuleGroupRepository;

describe("RunValidationsUseCase", () => {
    it("records the rule group of a successful run in its step", async () => {
        givenAReportWithoutBrokenRules();

        await runValidation({ ruleGroup: "immunizationRules" });

        expect(savedValidationStep()?.runParameters).toEqual({
            type: "VALIDATION",
            validationRuleGroupId: "immunizationRules",
        });
    });

    it("records nothing when the run fails", async () => {
        givenAReportWhoseValidationFails("Server error");

        await expect(runValidation({ ruleGroup: "immunizationRules" })).rejects.toThrow(
            "Server error"
        );

        verify(analysisRepository.save(anything(), anything())).never();
    });
});

/* Every test starts from new doubles */
function givenAReportWithoutBrokenRules() {
    const report = createReport({
        countriesAnalysis: ["spain"],
        sections: [aStep("validation")],
    });

    analysisRepository = mock<QualityAnalysisRepository>();
    when(analysisRepository.getById(anything(), anything())).thenReturn(Future.success(report));
    when(analysisRepository.save(anything(), anything())).thenReturn(Future.success(undefined));

    issueRepository = mock<IssueRepository>();
    when(issueRepository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );

    validationRuleGroupRepository = mock<ValidationRuleGroupRepository>();
    when(validationRuleGroupRepository.getById(anything())).thenReturn(
        Future.success({ id: "immunizationRules", name: "Immunization", description: undefined })
    );

    validationRuleAnalysisRepository = mock<ValidationRuleAnalysisRepository>();
    when(validationRuleAnalysisRepository.get(anything())).thenReturn(Future.success([]));
}

function givenAReportWhoseValidationFails(message: string) {
    givenAReportWithoutBrokenRules();
    when(validationRuleAnalysisRepository.get(anything())).thenReturn(
        Future.error(new Error(message))
    );
}

async function runValidation(options: { ruleGroup: string }) {
    const useCase = new RunValidationsUseCase(
        instance(analysisRepository),
        instance(issueRepository),
        instance(validationRuleAnalysisRepository),
        instance(validationRuleGroupRepository),
        instance(mock<CountryRepository>())
    );

    await useCase
        .execute({
            qualityAnalysisId: "report1",
            validationRuleGroupId: options.ruleGroup,
            sectionId: "validation",
            metadata: createMetadata(),
        })
        .toPromise();
}

function savedValidationStep() {
    const [reports] = capture(analysisRepository.save).last();
    return reports[0]?.sections.find(step => step.id === "validation");
}
