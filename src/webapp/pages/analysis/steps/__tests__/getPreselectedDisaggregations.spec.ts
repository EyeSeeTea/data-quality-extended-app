import { describe, expect, it } from "vitest";

import { getPreselectedDisaggregations } from "$/webapp/pages/analysis/steps/getPreselectedDisaggregations";

describe("getPreselectedDisaggregations", () => {
    it("leaves out the saved disaggregations that are not offered any more", () => {
        const preselected = getPreselectedDisaggregations(["sex", "deleted"], ["age", "sex"]);

        expect(preselected).toEqual(["sex"]);
    });

    it("preselects every disaggregation if none of the saved ones remain", () => {
        const preselected = getPreselectedDisaggregations(["deleted"], ["age", "sex"]);

        expect(preselected).toEqual(["age", "sex"]);
    });

    it("preselects every disaggregation without saved ones", () => {
        const preselected = getPreselectedDisaggregations(undefined, ["age", "sex"]);

        expect(preselected).toEqual(["age", "sex"]);
    });
});
