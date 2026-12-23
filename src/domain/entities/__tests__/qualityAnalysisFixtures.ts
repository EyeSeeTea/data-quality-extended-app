import { Module } from "$/domain/entities/Module";
import { QualityAnalysis, QualityAnalysisAttrs } from "$/domain/entities/QualityAnalysis";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";

/* A module named after its id */
export function aModule(id: string): Module {
    return { id, name: id, code: id, dataElements: [], disaggregations: [] };
}

/* A step of a report that has already run */
export function anExecutedStep(): QualityAnalysisSection {
    return QualityAnalysisSection.create({
        id: "outliers",
        name: "Outliers",
        description: "",
        issues: [],
        position: 1,
        status: "success",
    });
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
