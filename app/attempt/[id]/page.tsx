import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiButton, StartButton } from "@/components/Actions";
import AnswerReview from "@/components/AnswerReview";
import ObjectivePlayer from "@/components/ObjectivePlayer";
import Report from "@/components/Report";
import SpeakingPlayer from "@/components/SpeakingPlayer";
import WritingPlayer from "@/components/WritingPlayer";
import { requireUser } from "@/lib/auth";
import { attemptFor } from "@/lib/data";
import { pronunciationEnabled } from "@/lib/pronunciation";
import { publicContent } from "@/lib/score";
import { cap } from "@/lib/types";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const a = await attemptFor((await params).id, user).catch(() => notFound());
  const own = a.user_id === user.id;
  const heading = `${a.book_title} · Test ${a.test_number} · ${cap(a.module)}`;

  if (a.status === "in_progress" && own) {
    // The clock runs on the server's start time, so reloading does not reset it.
    const minutes = a.content.minutes ?? (a.module === "writing" || a.module === "reading" ? 60 : 30);
    const remaining = Math.max(1, Math.round(minutes * 60 - (Date.now() - +a.started_at) / 1000));
    const content = publicContent(a.content);
    return (
      <>
        <p className="muted">{heading}</p>
        {a.result?.error && <p className="error">{a.result.error}</p>}
        {a.module === "writing" ? <WritingPlayer content={content} attemptId={a.id} remaining={remaining} saved={[a.answers.task1 ?? "", a.answers.task2 ?? ""]} />
          : a.module === "speaking" ? <SpeakingPlayer content={content} attemptId={a.id} saved={a.answers.turns} pronunciation={pronunciationEnabled()} />
          : <ObjectivePlayer content={content} module={a.module} attemptId={a.id} remaining={remaining} saved={a.answers.q ?? {}} />}
      </>
    );
  }

  const rows = a.result?.rows;
  return (
    <>
      <h1>{heading}</h1>
      <p className="muted">{(a.submitted_at ?? a.started_at).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })}</p>
      {a.status !== "completed" ? (
        <div className="card">
          <p>{a.status === "failed" ? a.result?.error : a.status === "evaluating" ? "Marking is in progress. Refresh in a minute." : "This test is still in progress."}</p>
          {own && a.status !== "in_progress" && <ApiButton url={`/api/attempts/${a.id}/submit`} busyText="Marking…">Retry marking</ApiButton>}
        </div>
      ) : (
        <>
          <div className="card">
            <div className="score">
              <div><b>{a.band}</b><span>Estimated {a.module} band</span></div>
              {rows && <>
                <div><b>{a.raw}/{a.total}</b><span>Score</span></div>
                <div><b>{rows.filter((r) => r.status === "incorrect").length}</b><span>Incorrect</span></div>
                <div><b>{rows.filter((r) => r.status === "unanswered").length}</b><span>Unanswered</span></div>
              </>}
              {a.result?.tasks?.map((t, i) => <div key={i}><b>{t.band}</b><span>Task {i + 1} band</span></div>)}
            </div>
            {own && a.module_id && <StartButton moduleId={a.module_id} label="Retake" />} <Link href="/history">All results</Link>
          </div>
          {rows ? (
            <>
              <div className="card">
                {a.result!.review ? (
                  <>
                    <h2>Claude&apos;s review</h2><p>{a.result!.review.summary}</p>
                    {a.result!.review.mistakes.map((m) => <p key={m.n}><b>Q{m.n}.</b> {m.why} <em>Tip: {m.tip}</em></p>)}
                    <ul>{a.result!.review.studyPlan.map((x, i) => <li key={i}>{x}</li>)}</ul>
                  </>
                ) : own && <ApiButton url={`/api/attempts/${a.id}/extra`} body={{ kind: "review" }} busyText="Claude is reviewing…">Get Claude&apos;s review of my mistakes</ApiButton>}
              </div>
              <AnswerReview rows={rows} label={a.module === "reading" ? "Passage" : "Part"} />
              {a.module === "listening" && <details className="card"><summary>Transcript</summary>{a.content.sections.map((s: any, i: number) => <div key={i}><h3>{s.title}</h3>{(s.text || "No transcript provided.").split("\n").map((l: string, j: number) => <p key={j}>{l}</p>)}</div>)}</details>}
            </>
          ) : (
            <>
              <Report result={a.result!} attemptId={a.id} own={own} />
              <details className="card">
                <summary>What you submitted</summary>
                {a.module === "writing"
                  ? [1, 2].map((n) => <div key={n}><h3>Task {n}</h3><p className="muted">{a.content[`task${n}`].prompt}</p><p className="pre">{a.answers[`task${n}`]}</p></div>)
                  : a.answers.turns.map((t: any, i: number) => <div key={i}><p className="pre">{i + 1}. {t.answer || "(no answer)"}</p>{t.file && <audio controls src={`/api/files/${t.file}`} />}</div>)}
              </details>
            </>
          )}
        </>
      )}
    </>
  );
}
