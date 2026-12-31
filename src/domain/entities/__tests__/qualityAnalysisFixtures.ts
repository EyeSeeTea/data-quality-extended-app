import { Module } from "$/domain/entities/Module";
import { QualityAnalysis, QualityAnalysisAttrs } from "$/domain/entities/QualityAnalysis";
import {
    QualityAnalysisSection,
    SectionRunParameters,
} from "$/domain/entities/QualityAnalysisSection";

/* A module named after its id */
export function aModule(id: string): Module {
    return { id, name: id, code: id, dataElements: [], disaggregations: [] };
}

export function aStep(id: string, status = "pending"): QualityAnalysisSection {
    return QualityAnalysisSection.create({
        id: id,
        name: id,
        description: "",
        issues: [],
        position: 1,
        status: status,
    });
}

export function anOutliersStepRunWith(
    runParameters: SectionRunParameters | undefined,
    status = "success"
): QualityAnalysisSection {
    return QualityAnalysisSection.create({ ...aStep("outliers", status), runParameters });
}

/* A step of a report that has already run */
export function anExecutedStep(): QualityAnalysisSection {
    return aStep("outliers", "success");
}

/* A Child Health report with nothing selected or run; tests override what explains their case */
export function createReport(overrides: Partial<QualityAnalysisAttrs> = {}): QualityAnalysis {
    return QualityAnalysis.build({
        id: "report1",
        name: "Report",
        module: {
            id: "childHealth",
            name: "Child Health",
            code: "CH",
            dataElements: [],
            disaggregations: [],
        },
        startDate: "2025",
        endDate: "2025",
        status: "In Progress",
        lastModification: "",
        countriesAnalysis: [],
        dataSetSections: [],
        sections: [],
        sequential: { value: "DQ-1" },
        ...overrides,
    }).get();
}
