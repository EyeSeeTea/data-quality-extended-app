import { FutureData } from "$/data/api-futures";
import { getErrors } from "$/domain/entities/generic/Errors";
import { Future } from "$/domain/entities/generic/Future";
import { MetadataItem } from "$/domain/entities/MetadataItem";
import { QualityAnalysis } from "$/domain/entities/QualityAnalysis";
import { Id } from "$/domain/entities/Ref";
import { QualityAnalysisRepository } from "$/domain/repositories/QualityAnalysisRepository";
import { SequentialRepository } from "$/domain/repositories/SequentialRepository";
import { getUid } from "$/utils/uid";

export class RerunQualityAnalysisUseCase {
    constructor(
        private qualityAnalysisRepository: QualityAnalysisRepository,
        private sequentialRepository: SequentialRepository
    ) {}

    execute(options: RerunQualityAnalysisOptions): FutureData<Id> {
        return Future.joinObj({
            source: this.qualityAnalysisRepository.getById(
                options.qualityAnalysisId,
                options.metadata
            ),
            sequential: this.sequentialRepository.get(options.metadata),
        }).flatMap(({ source, sequential }) => {
            return source
                .copy({
                    id: getUid(`quality-analysis_${new Date().getTime()}`),
                    sequential: QualityAnalysis.buildSequential(sequential.value),
                    date: new Date(),
                })
                .match({
                    error: errors => Future.error(new Error(getErrors(errors))),
                    success: copy => {
                        return this.qualityAnalysisRepository
                            .save([copy], options.metadata)
                            .map(() => copy.id);
                    },
                });
        });
    }
}

type RerunQualityAnalysisOptions = {
    qualityAnalysisId: Id;
    metadata: MetadataItem;
};
