import type {Entity} from "../../ontology/types/Entity.ts";
import type {CQResult} from "../../competencyQuestions/model/CQResult.ts";

export type GraphView =
    | {kind: "root"}
    | {kind: "class", clazz: Entity}
    | {kind: "cq", result: CQResult}
    | {kind: "search", results: Entity[]}