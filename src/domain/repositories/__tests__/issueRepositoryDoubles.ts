import { anything, mock, when } from "ts-mockito";

import { Future } from "$/domain/entities/generic/Future";
import { IssueRepository } from "$/domain/repositories/IssueRepository";

/* Returns the mock, so tests can program more of it before using its instance */
export function mockIssueRepositoryWithoutIssues(): IssueRepository {
    const repository = mock<IssueRepository>();
    when(repository.get(anything())).thenReturn(
        Future.success({ rows: [], pagination: { page: 1, pageSize: 10, pageCount: 1, total: 0 } })
    );
    return repository;
}
