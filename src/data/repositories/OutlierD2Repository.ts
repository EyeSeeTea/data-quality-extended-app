import { D2Api } from "$/types/d2-api";
import { OutlierOptions, OutlierRepository } from "$/domain/repositories/OutlierRepository";
import { FutureData, apiToFuture } from "$/data/api-futures";
import { Id, Period } from "$/domain/entities/Ref";
import { Outlier } from "$/domain/entities/Outlier";
import { Maybe } from "$/utils/ts-utils";
import { Future } from "$/domain/entities/generic/Future";
import _ from "$/domain/entities/generic/Collection";

/* Keeps the URL short */
const DATA_ELEMENTS_PER_REQUEST = 100;

export class OutlierD2Repository implements OutlierRepository {
    constructor(private api: D2Api) {}

    export(options: OutlierOptions): FutureData<Outlier[]> {
        // https://docs.dhis2.org/en/develop/using-the-api/dhis-core-version-240/data-validation.html#request-query-parameters
        // The endpoint expects either `ds` (analyze every DE in the data set)
        // or `dx` (analyze specific DEs); when both are sent, `dx` is silently ignored
        // Omitting both returns error E2200.
        if (!options.dataElementIds) {
            return this.requestOutliers({ ds: options.moduleId }, options);
        }

        const requests = _(options.dataElementIds)
            .chunk(DATA_ELEMENTS_PER_REQUEST)
            .map(ids => this.requestOutliers({ dx: ids }, options))
            .value();

        return Future.sequential(requests).map(outliersByRequest => outliersByRequest.flat());
    }

    private requestOutliers(
        scope: { ds: Maybe<Id> } | { dx: Id[] },
        options: OutlierOptions
    ): FutureData<Outlier[]> {
        return apiToFuture(
            this.api.request<D2OutlierResponse>({
                method: "get",
                url: "/outlierDetection",
                params: {
                    ...scope,
                    ou: options.countryIds,
                    startDate: /^\d{4}$/.test(options.startDate)
                        ? `${options.startDate}-01-01`
                        : options.startDate,
                    endDate: /^\d{4}$/.test(options.endDate)
                        ? `${options.endDate}-12-31`
                        : options.endDate,
                    algorithm: options.algorithm,
                    threshold: options.threshold,
                },
            })
        )
            .map(response => {
                return response.outlierValues.map(d2Outlier => this.buildOutliers(d2Outlier));
            })
            .mapError(err => {
                const error = err as unknown as { response?: { data?: { message: string } } };
                return new Error(error.response?.data?.message || err.message);
            });
    }

    private buildOutliers(d2Outlier: D2Outlier): Outlier {
        return {
            categoryOptionId: d2Outlier.coc,
            countryId: d2Outlier.ou,
            dataElementId: d2Outlier.de,
            period: d2Outlier.pe,
            zScore: d2Outlier.zScore,
        };
    }
}

type D2Outlier = {
    de: Id;
    pe: Period;
    ou: Id;
    coc: Id;
    aoc: Id;
    zScore: Maybe<number>;
};

type D2OutlierResponse = {
    outlierValues: Array<D2Outlier>;
};
