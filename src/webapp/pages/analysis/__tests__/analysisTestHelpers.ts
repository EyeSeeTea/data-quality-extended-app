import { screen, within } from "@testing-library/react";
import { anything, instance, mock, when } from "ts-mockito";

import { D2Api } from "$/types/d2-api";

/* The organisation unit selector of d2-ui-components calls the API without a repository */
export function givenAnApiWithoutOrganisationUnitFilters() {
    const request = mock<ListRequest>();
    when(request.getData()).thenResolve({ objects: [] });

    const model = mock<ListModel>();
    when(model.get(anything())).thenReturn(instance(request));

    const models = mock<D2Api["models"]>();
    when(models.organisationUnitLevels).thenReturn(instance(model) as never);
    when(models.organisationUnitGroups).thenReturn(instance(model) as never);

    const api = mock(D2Api);
    when(api.models).thenReturn(instance(models));
    return api;
}

/* Only what the selector uses: the d2-api model types are too complex to double */
type ListRequest = { getData(): Promise<{ objects: never[] }> };
type ListModel = { get(options: object): ListRequest };

/* The d2-ui-components dropdown does not link its label to the control */
export function selector(labelText: string): HTMLElement {
    const label = screen.getByText(labelText, { selector: "label" });
    return within(label.parentElement as HTMLElement).getByRole("button");
}
