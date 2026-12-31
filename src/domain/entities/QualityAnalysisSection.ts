import { Struct } from "./generic/Struct";
import { QualityAnalysisIssue } from "./QualityAnalysisIssue";
import { Id } from "./Ref";

export interface QualityAnalysisSectionAttrs {
    id: Id;
    name: string;
    description: string;
    issues: QualityAnalysisIssue[];
    status: string;
    position: number;
    runParameters?: SectionRunParameters;
}

/** What a step was last run with. There is one variant for each type of step that saves it. */
export type SectionRunParameters =
    | { type: "OUTLIERS"; algorithm: string; threshold: string }
    | { type: "DISAGGREGATES"; disaggregationIds: Id[] }
    | { type: "DOUBLE_COUNTS_AND_MISSING_GP"; disaggregationIds: Id[]; threshold: string }
    | { type: "MISSING_NURSES"; disaggregationIds: Id[] }
    | { type: "VALIDATION"; validationRuleGroupId: Id };

export const SECTION_PENDING_STATE = "pending";

export class QualityAnalysisSection extends Struct<QualityAnalysisSectionAttrs>() {
    static getInitialStatus(): string {
        return SECTION_PENDING_STATE;
    }

    static isPending(section: QualityAnalysisSection): boolean {
        return section.status === SECTION_PENDING_STATE;
    }
}
