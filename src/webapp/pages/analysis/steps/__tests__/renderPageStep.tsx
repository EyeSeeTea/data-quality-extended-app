import React from "react";
import { vi } from "vitest";

import { createMetadata } from "$/data/repositories/__tests__/metadataFixtures";
import { createReport } from "$/domain/entities/__tests__/qualityAnalysisFixtures";
import { getReactComponent } from "$/utils/tests";
import { AppContextState } from "$/webapp/contexts/app-context";
import { MetadataItemContext } from "$/webapp/contexts/metadata-item-context";
import { PageStepProps } from "$/webapp/pages/analysis/AnalysisPage";

/* Renders a step of a report that only has that step */
export function renderPageStep(
    Step: React.ComponentType<PageStepProps>,
    props: Pick<PageStepProps, "section" | "title"> &
        Partial<Pick<PageStepProps, "disaggregations">>,
    context?: Partial<AppContextState>
) {
    return getReactComponent(
        <MetadataItemContext.Provider
            value={{ metadataItem: createMetadata(), setMetadataItem: vi.fn() }}
        >
            <Step
                analysis={createReport({ sections: [props.section] })}
                updateAnalysis={vi.fn()}
                qualityFilters={{ algorithm: "Z_SCORE", threshold: "3" }}
                updateQualityFilters={vi.fn()}
                disaggregations={undefined}
                {...props}
            />
        </MetadataItemContext.Provider>,
        context
    );
}
