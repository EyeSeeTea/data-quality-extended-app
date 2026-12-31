import React, { useState } from "react";
import { useAppContext } from "$/webapp/contexts/app-context";
import { QualityAnalysisSection } from "$/domain/entities/QualityAnalysisSection";
import { Option } from "$/webapp/entities/Option";
import _ from "$/domain/entities/generic/Collection";
import { UpdateAnalysisState } from "$/webapp/pages/analysis/AnalysisPage";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { Maybe } from "$/utils/ts-utils";
import { useMetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { SectionDisaggregation } from "$/domain/entities/SectionDisaggregation";
import { getPreselectedDisaggregations } from "$/webapp/pages/analysis/steps/getPreselectedDisaggregations";

export function useDisaggregatesStep(props: UseDisaggregatesStepProps) {
    const { analysis, section, updateAnalysis, disaggregations } = props;
    const { compositionRoot } = useAppContext();
    const { metadataItem } = useMetadataItemContext();

    const [reload, refreshReload] = React.useState(0);
    const [isLoading, setLoading] = useState<boolean>(false);
    const [error, setError] = React.useState<Maybe<string>>(undefined);

    const [selectedDisaggregations, setSelectedDisaggregations] = React.useState<string[]>([]);

    const disaggregationOptions: Option[] = React.useMemo(() => {
        if (!disaggregations) return [];
        return disaggregations
            .map(disaggregation => ({
                text: disaggregation.name,
                value: disaggregation.id,
            }))
            .sort((a, b) => a.text.localeCompare(b.text));
    }, [disaggregations]);

    React.useEffect(() => {
        const { runParameters } = section;
        const savedIds =
            runParameters?.type === "DISAGGREGATES" ? runParameters.disaggregationIds : undefined;

        const offeredIds = disaggregationOptions.map(item => item.value);

        setSelectedDisaggregations(getPreselectedDisaggregations(savedIds, offeredIds));
    }, [disaggregationOptions, section]);

    const handleChange = React.useCallback((values: string[]) => {
        setSelectedDisaggregations(values);
    }, []);

    const runAnalysis = React.useCallback(() => {
        if (!analysis) return false;
        setLoading(true);
        compositionRoot.missingDisaggregates.get
            .execute({
                analysisId: analysis.id,
                disaggregationsIds: selectedDisaggregations,
                sectionId: section.id,
                metadata: metadataItem,
                sectionDisaggregations: disaggregations || [],
            })
            .run(
                result => {
                    refreshReload(reload + 1);
                    updateAnalysis(result);
                    setLoading(false);
                },
                err => {
                    setError(err.message);
                    setLoading(false);
                }
            );
    }, [
        analysis,
        compositionRoot.missingDisaggregates.get,
        metadataItem,
        reload,
        section.id,
        selectedDisaggregations,
        updateAnalysis,
        disaggregations,
    ]);

    return {
        analysis,
        disaggregationOptions: disaggregationOptions,
        handleChange,
        runAnalysis,
        selectedDisaggregations,
        reload,
        isLoading,
        error,
    };
}

type UseDisaggregatesStepProps = {
    analysis: QualityAnalysis;
    section: QualityAnalysisSection;
    updateAnalysis: UpdateAnalysisState;
    disaggregations: Maybe<SectionDisaggregation[]>;
};
