import { render, RenderResult } from "@testing-library/react";
import { LoadingProvider, SnackbarProvider } from "@eyeseetea/d2-ui-components";
import { ReactNode } from "react";
import { AppContext, AppContextState } from "$/webapp/contexts/app-context";
import { getTestCompositionRoot, Repositories } from "$/CompositionRoot";
import { createAdminUser } from "$/domain/entities/__tests__/userFixtures";
import { D2Api } from "$/types/d2-api";

export function getTestContext(repositoriesToOverwrite?: Partial<Repositories>) {
    const context: AppContextState = {
        currentUser: createAdminUser(),
        compositionRoot: getTestCompositionRoot(repositoriesToOverwrite),
        api: {} as D2Api,
        validationRuleGroups: [],
    };

    return context;
}

export function getReactComponent(
    children: ReactNode,
    contextToOverwrite?: Partial<AppContextState>
): RenderResult {
    const context = { ...getTestContext(), ...contextToOverwrite };

    return render(
        <AppContext.Provider value={context}>
            <SnackbarProvider>
                {/* @ts-ignore: typed without children, as in App.tsx */}
                <LoadingProvider>{children}</LoadingProvider>
            </SnackbarProvider>
        </AppContext.Provider>
    );
}
