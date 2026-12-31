import { FutureData } from "$/data/api-futures";
import { Future } from "$/domain/entities/generic/Future";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { Id } from "$/domain/entities/Ref";
import {
    QualityAnalysisOptions,
    QualityAnalysisPaginated,
    QualityAnalysisRepository,
} from "$/domain/repositories/QualityAnalysisRepository";

/* Keeps what was saved apart from the initial reports, so tests can tell whether a save happened */
export class InMemoryQualityAnalysisRepository implements QualityAnalysisRepository {
    private saved = new Map<Id, QualityAnalysis>();

    constructor(private initial: QualityAnalysis[]) {}

    get(options: QualityAnalysisOptions): FutureData<QualityAnalysisPaginated> {
        const { ids } = options.filters;
        const rows = this.reports().filter(report => !ids || ids.includes(report.id));

        return Future.success({
            rows,
            pagination: { ...options.pagination, pageCount: 1, total: rows.length },
        });
    }

    getById(id: Id): FutureData<QualityAnalysis> {
        const report = this.reports().find(report => report.id === id);

        return report ? Future.success(report) : Future.error(new Error(`Report ${id} not found`));
    }

    save(reports: QualityAnalysis[]): FutureData<void> {
        reports.forEach(report => this.saved.set(report.id, report));

        return Future.success(undefined);
    }

    remove(id: Id): FutureData<void> {
        this.initial = this.initial.filter(report => report.id !== id);
        this.saved.delete(id);

        return Future.success(undefined);
    }

    removeAll(): FutureData<void> {
        this.initial = [];
        this.saved.clear();

        return Future.success(undefined);
    }

    savedReports(): QualityAnalysis[] {
        return [...this.saved.values()];
    }

    firstSavedReport(): QualityAnalysis {
        const [report] = this.savedReports();
        if (!report) throw new Error("No report was saved");
        return report;
    }

    private reports(): QualityAnalysis[] {
        const reports = new Map(this.initial.map(report => [report.id, report]));
        this.saved.forEach((report, id) => reports.set(id, report));
        return [...reports.values()];
    }
}
