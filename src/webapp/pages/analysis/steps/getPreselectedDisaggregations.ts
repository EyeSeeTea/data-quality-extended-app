import { Id } from "$/domain/entities/Ref";
import { Maybe } from "$/utils/ts-utils";

/** The saved disaggregations that are still offered, or all of them if none remain */
export function getPreselectedDisaggregations(savedIds: Maybe<Id[]>, offeredIds: Id[]): Id[] {
    const remainingIds = savedIds?.filter(id => offeredIds.includes(id)) ?? [];

    return remainingIds.length > 0 ? remainingIds : offeredIds;
}
