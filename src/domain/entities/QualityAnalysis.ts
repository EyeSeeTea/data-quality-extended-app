import { Either } from "./generic/Either";
import { ValidationError } from "./generic/Errors";
import { Struct } from "./generic/Struct";
import { validateRequired } from "./generic/validations";
import { Module } from "./Module";
import { QualityAnalysisSection } from "./QualityAnalysisSection";
import { QualityAnalysisStatus } from "./QualityAnalysisStatus";
import { Id } from "./Ref";
import { Sequential } from "./Sequential";

export interface QualityAnalysisAttrs {
    id: Id;
    endDate: string;
    module: Module;
    name: string;
    startDate: string;
    status: QualityAnalysisStatus;
    sections: QualityAnalysisSection[];
    /** Selected sections of the dataset. Empty means the whole dataset. */
    dataSetSections: Id[];
    lastModification: string;
    countriesAnalysis: Id[];
    sequential: Sequential;
}

export class QualityAnalysis extends Struct<QualityAnalysisAttrs>() {
    static build(
        attrs: QualityAnalysisAttrs
    ): Either<ValidationError<QualityAnalysis>[], QualityAnalysis> {
        const qualityAnalysis = new QualityAnalysis({ ...attrs, name: attrs.name });
        const errors: ValidationError<QualityAnalysis>[] = QualityAnalysis.getErrors(
            qualityAnalysis,
            { validateCountries: false }
        );
        return errors.length === 0 ? Either.success(qualityAnalysis) : Either.error(errors);
    }

    private static getErrors(
        qualityAnalysis: QualityAnalysis,
        options: { validateCountries: boolean }
    ): ValidationError<QualityAnalysis>[] {
        const countryProperty = options.validateCountries
            ? [
                  {
                      property: "countriesAnalysis" as const,
                      errors: validateRequired(
                          qualityAnalysis.countriesAnalysis,
                          "country_validation"
                      ),
                      value: qualityAnalysis.countriesAnalysis,
                  },
              ]
            : [];
        return [
            {
                property: "name" as const,
                errors: validateRequired(qualityAnalysis.name),
                value: qualityAnalysis.name,
            },
            {
                property: "module" as const,
                errors: validateRequired(qualityAnalysis.module.id),
                value: qualityAnalysis.module.id,
            },
            {
                property: "startDate" as const,
                errors: validateRequired(qualityAnalysis.startDate),
                value: qualityAnalysis.startDate,
            },
            {
                property: "endDate" as const,
                errors: validateRequired(qualityAnalysis.endDate),
                value: qualityAnalysis.endDate,
            },
            {
                property: "status" as const,
                errors: validateRequired(qualityAnalysis.status),
                value: qualityAnalysis.status,
            },
            ...countryProperty,
        ].filter(validation => validation.errors.length > 0);
    }

    static updateConfiguration(
        attrs: QualityAnalysisAttrs
    ): Either<ValidationError<QualityAnalysis>[], QualityAnalysis> {
        const qualityAnalysis = this.build(attrs).get();
        const errors: ValidationError<QualityAnalysis>[] = QualityAnalysis.getErrors(
            qualityAnalysis,
            { validateCountries: true }
        );
        return errors.length === 0 ? Either.success(qualityAnalysis) : Either.error(errors);
    }

    /* The selected sections belong to a dataset, so a different dataset clears them */
    changeModule(module: Module): QualityAnalysis {
        const isSameModule = module.id === this.module.id;

        return this._update({
            module,
            dataSetSections: isSameModule ? this.dataSetSections : [],
        });
    }

    /* A new report to check the same data again: same configuration, nothing run yet */
    copy(newValues: {
        id: Id;
        sequential: Sequential;
        date: Date;
    }): Either<ValidationError<QualityAnalysis>[], QualityAnalysis> {
        return QualityAnalysis.build({
            ...this._getAttributes(),
            id: newValues.id,
            sequential: newValues.sequential,
            name: this.buildCopyName(newValues.date),
            status: "In Progress",
            lastModification: "",
            sections: this.sections.map(section => {
                return QualityAnalysisSection.create({
                    ...section,
                    status: QualityAnalysisSection.getInitialStatus(),
                    issues: [],
                });
            }),
        });
    }

    /* The date replaces the one of an earlier copy, so the name does not grow */
    private buildCopyName(date: Date): string {
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const originalName = this.name.replace(/ \(\d{4}-\d{2}-\d{2}\)$/, "");

        return `${originalName} (${date.getFullYear()}-${month}-${day})`;
    }

    static hasExecutedSections(qualityAnalysis: QualityAnalysis): boolean {
        return qualityAnalysis.sections.some(section => section.status !== "pending");
    }

    static buildSequential(value: string): Sequential {
        return { value: `DQ-${value}` };
    }

    static buildDefaultName(name: string, prefix: string): string {
        if (!prefix) throw Error("Prefix is required");
        if (name) return name;
        const date = new Date();
        const formattedDate = date.toISOString().replace(/[-:T.]/g, "_");
        return `${prefix} - ${formattedDate}`;
    }
}
