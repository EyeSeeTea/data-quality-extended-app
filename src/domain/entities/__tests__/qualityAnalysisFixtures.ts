import { QualityAnalysis, QualityAnalysisAttrs } from "$/domain/entities/QualityAnalysis";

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
