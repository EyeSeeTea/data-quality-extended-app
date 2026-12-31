import React from "react";
import { useAppContext } from "$/webapp/contexts/app-context";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import { ValidationRuleGroup } from "$/domain/entities/ValidationRuleGroup";
import { UpdateAnalysisState } from "$/webapp/pages/analysis/AnalysisPage";
import { Maybe } from "$/utils/ts-utils";
import { useMetadataItemContext } from "$/webapp/contexts/metadata-item-context";

export function useValidationStep(props: UseValidationStepProps) {
    const { analysis, section, updateAnalysis } = props;
    const { compositionRoot, validationRuleGroups } = useAppContext();
    const { metadataItem } = useMetadataItemContext();

    const [isLoading, setLoading] = React.useState<boolean>(false);
    const [error, setError] = React.useState<Maybe<string>>(undefined);

    const [reload, refreshReload] = React.useState(0);
    const [selectedValidationRule, setSelectedValidationRule] = React.useState<Maybe<string>>(() =>
        getSavedRuleGroupId(section, validationRuleGroups)
    );

    const handleChange = (value: Maybe<string>) => {
        setSelectedValidationRule(value);
    };

    const runAnalysis = React.useCallback(() => {
        setLoading(true);
        compositionRoot.validationRules.run
            .execute({
                qualityAnalysisId: analysis.id,
                validationRuleGroupId: selectedValidationRule || "",
                sectionId: section.id,
                metadata: metadataItem,
            })
            .run(
                analysis => {
                    refreshReload(reload + 1);
                    updateAnalysis(analysis);
                    setLoading(false);
                },
                err => {
                    setError(err.message);
                    setLoading(false);
                }
            );
    }, [
        compositionRoot.validationRules.run,
        analysis.id,
        selectedValidationRule,
        section.id,
        reload,
        updateAnalysis,
        metadataItem,
    ]);

    const validationRulesOptions = React.useMemo(() => {
        return validationRuleGroups.map(validationRuleGroup => {
            return { text: validationRuleGroup.name, value: validationRuleGroup.id };
        });
    }, [validationRuleGroups]);

    return {
        analysis,
        reload,
        validationRules: validationRulesOptions,
        handleChange,
        runAnalysis,
        selectedValidationRule,
        setSelectedValidationRule,
        isLoading,
        error,
    };
}

/** The rule group of the last run, or none if it no longer exists */
function getSavedRuleGroupId(
    section: QualityAnalysisSection,
    ruleGroups: ValidationRuleGroup[]
): string {
    const parameters = section.runParameters;
    if (parameters?.type !== "VALIDATION") return "";

    const savedGroup = ruleGroups.find(group => group.id === parameters.validationRuleGroupId);
    return savedGroup?.id ?? "";
}

type UseValidationStepProps = {
    analysis: QualityAnalysis;
    section: QualityAnalysisSection;
    updateAnalysis: UpdateAnalysisState;
};
