import { describe, expect, it, vi } from "vitest";
import { aModule, createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { QualityAnalysis, QualityAnalysisAttrs } from "$/domain/entities/QualityAnalysis";

function createQualityAnalysis(data: Partial<QualityAnalysisAttrs>) {
    return QualityAnalysis.build({
        ...data,
        status: data.status || "In Progress",
        id: "1",
        endDate: "2021-01-01",
        module: { id: "1", code: "1", name: "Module 1", dataElements: [], disaggregations: [] },
        name: data.name || "",
        startDate: "2021-01-01",
        sections: [],
        dataSetSections: [],
        lastModification: "",
        countriesAnalysis: [],
        sequential: { value: "0000001" },
    });
}

describe("Quality Analysis", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("should throw Error if required attributes are not present", () => {
        expect(() => createQualityAnalysis({}).get()).toThrow();
    });

    it("should generate a default name with the format: [#{value} - #{currentdate}]", () => {
        const date = new Date("2024-01-31T08:22:51.051Z");
        vi.setSystemTime(date);
        const fakeUserName = "john";
        const qualityAnalysisName = QualityAnalysis.buildDefaultName("", fakeUserName);
        expect(qualityAnalysisName).toBe(`${fakeUserName} - 2024_01_31_08_22_51_051Z`);
    });
});

describe("QualityAnalysis.changeModule", () => {
    it("clears the selected dataset sections when the module is a different one", () => {
        const report = createReport({
            module: aModule("childHealth"),
            dataSetSections: ["immunization"],
        });

        const changed = report.changeModule(aModule("reproductiveHealth"));

        expect(changed.module.id).toEqual("reproductiveHealth");
        expect(changed.dataSetSections).toEqual([]);
    });

    it("keeps the selected dataset sections when the module is the same", () => {
        const report = createReport({
            module: aModule("childHealth"),
            dataSetSections: ["immunization"],
        });

        const changed = report.changeModule(aModule("childHealth"));

        expect(changed.dataSetSections).toEqual(["immunization"]);
    });
});

describe("QualityAnalysis.copy name", () => {
    it("adds the date of the copy", () => {
        const report = givenAReportNamed("TB annual");

        const copy = copyOn(report, new Date(2026, 11, 29));

        expect(copy.name).toEqual("TB annual (2026-12-29)");
    });

    it("replaces the date of an earlier copy", () => {
        const report = givenAReportNamed("TB annual (2026-12-29)");

        const copy = copyOn(report, new Date(2027, 0, 15));

        expect(copy.name).toEqual("TB annual (2027-01-15)");
    });
});

function givenAReportNamed(name: string): QualityAnalysis {
    return createReport({ name: name });
}

function copyOn(report: QualityAnalysis, date: Date): QualityAnalysis {
    return report.copy({ id: "copy", sequential: { value: "DQ-2" }, date: date }).get();
}
