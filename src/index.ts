import "./server/edge/polyfills";
import { ApiRequest, ApiResponse } from "./lib/http";
import { aiEnabled, needsAi } from "./server/config/features";
import { runWithRequestDb } from "./server/db/client";
import { getCorsHeaders, withCors } from "./server/edge/cors";
import {
  handleGetProfile,
  handlePostProfile,
  handleResetProfile,
} from "./routes/onboarding-profile";
import {
  handleGetPlatformConfig,
  handlePostPlatformConfig,
} from "./routes/platform-config";
import {
  handlePostResume,
  handleDeleteResume,
} from "./routes/onboarding-resume";
import {
  handleGetDashboardProgress,
  handlePostDashboardToday,
  handlePostDashboardTaskToggle,
  handlePostDashboardTopicDone,
  handlePostDashboardTopicStart,
} from "./routes/dashboard-progress";
import { handleGetCompanyFocus } from "./routes/company-focus";
import { handlePostPlanGenerate } from "./routes/plan-generate";
import { handleGetTopicQuickCheck, handlePostTopicQuickCheck } from "./routes/topic-quick-check";
import { handleGetSubscriptionPlans } from "./routes/subscription-plans";
import { handlePostPracticeSubmit } from "./routes/practice-submit";
import { handlePostMockInterviewEnd } from "./routes/mock-interview-end";
import { handleGetEvaluationReport } from "./routes/evaluation-report";
import { handleGetRevisionItems, handlePostRevisionItems } from "./routes/revision-items";
import {
  handleGetVoiceSessionConfig,
  handlePostMockInterviewStart,
  handlePostVoiceSynthesize,
  handlePostVoiceTranscribe,
  handlePostVoiceInterrupt,
} from "./routes/voice-gateway";
import { handlePostAiAssessmentStart, handlePostAiAssessmentFinish } from "./routes/ai-assessment";
import {
  handleGetAuthConfig,
  handleGetAuthMe,
  handleGetGoogleOAuthCallback,
  handleGetGoogleOAuthRedirect,
  handlePostAuthLogout,
  handlePostGoogleIdToken,
  handlePostLogin,
  handlePostRegister,
  handlePostResendVerification,
  handlePostVerifyEmail,
  handlePostForgotPassword,
  handlePostVerifyResetCode,
  handlePostResetPassword,
} from "./routes/auth";
import {
  handlePatchUserProfile,
  handlePostChangePassword,
} from "./routes/user-profile";
import {
  handlePostAdminLogin,
  handlePostAdminGoogle,
  handlePostAdminRequestAccess,
  handleGetAdminMe,
  handlePostAdminLogout,
} from "./routes/admin-auth";
import {
  handleGetNeo4jOverview,
  handleGetNeo4jDomains,
  handleGetNeo4jCategories,
  handlePostNeo4jCategory,
  handlePutNeo4jCategory,
  handleDeleteNeo4jCategory,
  handleGetNeo4jTopics,
  handlePostNeo4jTopic,
  handlePutNeo4jTopic,
  handleDeleteNeo4jTopic,
  handleGetNeo4jQuestions,
  handlePostNeo4jQuestion,
  handlePutNeo4jQuestion,
  handleDeleteNeo4jQuestion,
} from "./routes/admin-curriculum";
import {
  handleGetNeo4jPending,
  handlePostNeo4jApprove,
  handlePostNeo4jReject,
} from "./routes/admin-approvals";
import {
  handleGetAdminCandidates,
  handleGetAdminCandidateDetail,
  handlePatchAdminCandidateSubscription,
  handlePostAdminBlockCandidate,
  handlePostAdminUnblockCandidate,
  handlePostAdminResetQuota,
} from "./routes/admin-candidates";
import {
  handleGetAdminTeam,
  handleGetAdminTeamPending,
  handlePatchAdminTeamApprove,
  handlePatchAdminTeamReject,
  handlePatchAdminTeamRole,
  handlePostAdminTeamBlock,
  handlePostAdminTeamUnblock,
  handleGetAdminAuditLogs,
} from "./routes/admin-team";
import {
  handleGetCurriculumDomains,
  handleGetCurriculumHierarchy,
  handleGetCurriculumTopicDetail,
  handleGetCurriculumTopicQuestions,
  handlePostCurriculumPublish,
} from "./routes/curriculum";
import {
  handleGetTopicLesson,
  handleAdminListLessons,
  handleAdminGetLesson,
  handleAdminSaveLessonDraft,
  handleAdminPublishLesson,
  handleAdminRollbackLesson,
} from "./routes/lessons";
import { handlePostFeedback } from "./routes/feedback";
import { handleGetAdminFeedback } from "./routes/admin-feedback";
import { handleGetAdminMetrics } from "./routes/admin-metrics";
import { handlePostPracticeSessionTurn } from "./routes/practice-interviewer";

export type BackendEnv = Record<string, string | undefined>;

function syncEnvToProcess(env: BackendEnv): void {
  if (typeof process === "undefined" || !process.env) return;
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string" && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

const worker = {
  async fetch(
    request: Request,
    env: BackendEnv = {},
    ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
  ): Promise<Response> {
    syncEnvToProcess(env);

    const origin = request.headers.get("Origin");

    // 1. Handle CORS Preflight Requests
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(origin),
      });
    }

    const req = ApiRequest.from(request);
    const { pathname } = req.nextUrl;
    const method = req.method.toUpperCase();

    return runWithRequestDb(
      async () => {
        let response: Response;

        try {
      // Health Check
      if (pathname === "/" || pathname === "/api/health") {
        response = ApiResponse.json({
          status: "ok",
          service: "prepinminutes-backend",
          runtime: "cloudflare-workers",
          timestamp: new Date().toISOString(),
        });
      }
      // AI is switched off (ENABLE_AI): refuse what cannot work without it.
      else if (needsAi(pathname) && !aiEnabled()) {
        response = ApiResponse.json(
          { error: "AI_DISABLED", message: "This feature is not available yet." },
          { status: 503 }
        );
      }
      // Authentication & Google Single Sign-On (OAuth 2.0 Redirect + Google ID Token Verification)
      else if (pathname === "/api/auth/config" && method === "GET") {
        response = await handleGetAuthConfig();
      }
      // Admin Control Plane Authentication
      else if (pathname === "/api/admin/auth/login" && method === "POST") {
        response = await handlePostAdminLogin(req);
      } else if (pathname === "/api/admin/auth/google" && method === "POST") {
        response = await handlePostAdminGoogle(req);
      } else if (pathname === "/api/admin/auth/request-access" && method === "POST") {
        response = await handlePostAdminRequestAccess(req);
      } else if (pathname === "/api/admin/auth/me" && method === "GET") {
        response = await handleGetAdminMe(req);
      } else if (pathname === "/api/admin/auth/logout" && method === "POST") {
        response = await handlePostAdminLogout();
      }
      else if (pathname === "/api/feedback" && method === "POST") {
        response = await handlePostFeedback(req);
      } else if (pathname === "/api/admin/feedback" && method === "GET") {
        response = await handleGetAdminFeedback(req);
      } else if (pathname === "/api/admin/metrics" && method === "GET") {
        response = await handleGetAdminMetrics(req);
      }
      // Admin Neo4j Knowledge Graph Curriculum & Overview
      else if (pathname === "/api/admin/neo4j/overview" && method === "GET") {
        response = await handleGetNeo4jOverview(req);
      } else if (pathname === "/api/admin/neo4j/domains" && method === "GET") {
        response = await handleGetNeo4jDomains(req);
      } else if (pathname === "/api/admin/neo4j/categories" && method === "GET") {
        response = await handleGetNeo4jCategories(req);
      } else if (pathname === "/api/admin/neo4j/categories" && method === "POST") {
        response = await handlePostNeo4jCategory(req);
      } else if (pathname.startsWith("/api/admin/neo4j/categories/") && method === "PUT") {
        const slug = pathname.replace("/api/admin/neo4j/categories/", "").replace(/\/$/, "");
        response = await handlePutNeo4jCategory(req, slug);
      } else if (pathname.startsWith("/api/admin/neo4j/categories/") && method === "DELETE") {
        const slug = pathname.replace("/api/admin/neo4j/categories/", "").replace(/\/$/, "");
        response = await handleDeleteNeo4jCategory(req, slug);
      } else if (pathname === "/api/admin/neo4j/topics" && method === "GET") {
        response = await handleGetNeo4jTopics(req);
      } else if (pathname === "/api/admin/neo4j/topics" && method === "POST") {
        response = await handlePostNeo4jTopic(req);
      } else if (pathname.startsWith("/api/admin/neo4j/topics/") && method === "PUT") {
        const slug = pathname.replace("/api/admin/neo4j/topics/", "").replace(/\/$/, "");
        response = await handlePutNeo4jTopic(req, slug);
      } else if (pathname.startsWith("/api/admin/neo4j/topics/") && method === "DELETE") {
        const slug = pathname.replace("/api/admin/neo4j/topics/", "").replace(/\/$/, "");
        response = await handleDeleteNeo4jTopic(req, slug);
      } else if (pathname === "/api/admin/neo4j/questions" && method === "GET") {
        response = await handleGetNeo4jQuestions(req);
      } else if (pathname === "/api/admin/neo4j/questions" && method === "POST") {
        response = await handlePostNeo4jQuestion(req);
      } else if (pathname.startsWith("/api/admin/neo4j/questions/") && method === "PUT") {
        const id = pathname.replace("/api/admin/neo4j/questions/", "").replace(/\/$/, "");
        response = await handlePutNeo4jQuestion(req, id);
      } else if (pathname.startsWith("/api/admin/neo4j/questions/") && method === "DELETE") {
        const id = pathname.replace("/api/admin/neo4j/questions/", "").replace(/\/$/, "");
        response = await handleDeleteNeo4jQuestion(req, id);
      }
      // Admin Neo4j Staging & Approval Gate
      else if (pathname === "/api/admin/neo4j/pending" && method === "GET") {
        response = await handleGetNeo4jPending(req);
      } else if (pathname === "/api/admin/neo4j/approve" && method === "POST") {
        response = await handlePostNeo4jApprove(req);
      } else if (pathname === "/api/admin/neo4j/reject" && method === "POST") {
        response = await handlePostNeo4jReject(req);
      } else if (
        (pathname === "/api/admin/curriculum/publish" || pathname === "/api/admin/neo4j/publish") &&
        method === "POST"
      ) {
        response = await handlePostCurriculumPublish(req);
      }
      // Admin Multi-Domain Lesson Editor (Draft / Publish / Rollback)
      else if (pathname === "/api/admin/lessons" && method === "GET") {
        response = await handleAdminListLessons(req);
      } else if (pathname.startsWith("/api/admin/lessons/") && pathname.endsWith("/draft") && method === "PUT") {
        const slug = pathname.replace("/api/admin/lessons/", "").replace(/\/draft$/, "");
        response = await handleAdminSaveLessonDraft(req, slug);
      } else if (pathname.startsWith("/api/admin/lessons/") && pathname.endsWith("/publish") && method === "POST") {
        const slug = pathname.replace("/api/admin/lessons/", "").replace(/\/publish$/, "");
        response = await handleAdminPublishLesson(req, slug);
      } else if (pathname.startsWith("/api/admin/lessons/") && pathname.endsWith("/rollback") && method === "POST") {
        const slug = pathname.replace("/api/admin/lessons/", "").replace(/\/rollback$/, "");
        response = await handleAdminRollbackLesson(req, slug);
      } else if (pathname.startsWith("/api/admin/lessons/") && method === "GET") {
        const slug = pathname.replace("/api/admin/lessons/", "").replace(/\/$/, "");
        response = await handleAdminGetLesson(req, slug);
      }
      // Module A: Admin Candidate Directory & Subscriptions
      else if (pathname === "/api/admin/candidates" && method === "GET") {
        response = await handleGetAdminCandidates(req);
      } else if (pathname.startsWith("/api/admin/candidates/") && pathname.endsWith("/subscription") && method === "PATCH") {
        const id = pathname.replace("/api/admin/candidates/", "").replace("/subscription", "");
        response = await handlePatchAdminCandidateSubscription(req, id);
      } else if (pathname.startsWith("/api/admin/candidates/") && pathname.endsWith("/block") && method === "POST") {
        const id = pathname.replace("/api/admin/candidates/", "").replace("/block", "");
        response = await handlePostAdminBlockCandidate(req, id);
      } else if (pathname.startsWith("/api/admin/candidates/") && pathname.endsWith("/unblock") && method === "POST") {
        const id = pathname.replace("/api/admin/candidates/", "").replace("/unblock", "");
        response = await handlePostAdminUnblockCandidate(req, id);
      } else if (pathname.startsWith("/api/admin/candidates/") && pathname.endsWith("/reset-quota") && method === "POST") {
        const id = pathname.replace("/api/admin/candidates/", "").replace("/reset-quota", "");
        response = await handlePostAdminResetQuota(req, id);
      } else if (pathname.startsWith("/api/admin/candidates/") && method === "GET") {
        const id = pathname.replace("/api/admin/candidates/", "").replace(/\/$/, "");
        response = await handleGetAdminCandidateDetail(req, id);
      }
      // Module B: Admin HOD Team Management & Staff Approvals (Root HOD Only)
      else if (pathname === "/api/admin/team" && method === "GET") {
        response = await handleGetAdminTeam(req);
      } else if (pathname === "/api/admin/team/pending" && method === "GET") {
        response = await handleGetAdminTeamPending(req);
      } else if (pathname === "/api/admin/team/audit-logs" && method === "GET") {
        response = await handleGetAdminAuditLogs(req);
      } else if (pathname.startsWith("/api/admin/team/") && pathname.endsWith("/approve") && method === "PATCH") {
        const id = pathname.replace("/api/admin/team/", "").replace("/approve", "");
        response = await handlePatchAdminTeamApprove(req, id);
      } else if (pathname.startsWith("/api/admin/team/") && pathname.endsWith("/reject") && method === "PATCH") {
        const id = pathname.replace("/api/admin/team/", "").replace("/reject", "");
        response = await handlePatchAdminTeamReject(req, id);
      } else if (pathname.startsWith("/api/admin/team/") && pathname.endsWith("/role") && method === "PATCH") {
        const id = pathname.replace("/api/admin/team/", "").replace("/role", "");
        response = await handlePatchAdminTeamRole(req, id);
      } else if (pathname.startsWith("/api/admin/team/") && pathname.endsWith("/block") && method === "POST") {
        const id = pathname.replace("/api/admin/team/", "").replace("/block", "");
        response = await handlePostAdminTeamBlock(req, id);
      } else if (pathname.startsWith("/api/admin/team/") && pathname.endsWith("/unblock") && method === "POST") {
        const id = pathname.replace("/api/admin/team/", "").replace("/unblock", "");
        response = await handlePostAdminTeamUnblock(req, id);
      } else if (pathname === "/api/auth/google" && method === "GET") {
        response = await handleGetGoogleOAuthRedirect(req);
      } else if (pathname === "/api/auth/google/callback" && method === "GET") {
        response = await handleGetGoogleOAuthCallback(req);
      } else if (
        (pathname === "/api/auth/google/token" || pathname === "/api/auth/google") &&
        method === "POST"
      ) {
        response = await handlePostGoogleIdToken(req);
      } else if (pathname === "/api/auth/me" && method === "GET") {
        response = await handleGetAuthMe(req);
      } else if (pathname === "/api/auth/logout" && method === "POST") {
        response = await handlePostAuthLogout();
      } else if (pathname === "/api/auth/register" && method === "POST") {
        response = await handlePostRegister(req);
      } else if (pathname === "/api/auth/login" && method === "POST") {
        response = await handlePostLogin(req);
      } else if (pathname === "/api/auth/verify-email" && method === "POST") {
        response = await handlePostVerifyEmail(req);
      } else if (pathname === "/api/auth/resend-verification" && method === "POST") {
        response = await handlePostResendVerification(req);
      } else if (pathname === "/api/auth/forgot-password" && method === "POST") {
        response = await handlePostForgotPassword(req);
      } else if (pathname === "/api/auth/verify-reset-code" && method === "POST") {
        response = await handlePostVerifyResetCode(req);
      } else if (pathname === "/api/auth/reset-password" && method === "POST") {
        response = await handlePostResetPassword(req);
      } else if (pathname === "/api/user/profile" && method === "PATCH") {
        response = await handlePatchUserProfile(req);
      } else if (pathname === "/api/auth/change-password" && method === "POST") {
        response = await handlePostChangePassword(req);
      }
      // Onboarding Profile
      else if (pathname === "/api/onboarding/profile" && method === "GET") {
        response = await handleGetProfile(req);
      } else if (pathname === "/api/onboarding/profile" && method === "POST") {
        response = await handlePostProfile(req);
      } else if (pathname === "/api/onboarding/profile/reset" && method === "POST") {
        response = await handleResetProfile(req);
      }
      // Platform Configuration & Admin Settings
      // Public pricing: active subscription plans from the admin panel
      else if (pathname === "/api/plans" && method === "GET") {
        response = await handleGetSubscriptionPlans(req);
      }
      else if (pathname === "/api/platform/config" && method === "GET") {
        response = await handleGetPlatformConfig(req);
      } else if (
        (pathname === "/api/admin/settings" ||
          pathname === "/api/admin/platform-config" ||
          pathname === "/api/platform/config") &&
        method === "POST"
      ) {
        response = await handlePostPlatformConfig(req);
      }
      // Onboarding Resume PDF & pgvector Embeddings
      else if (pathname === "/api/onboarding/resume" && method === "POST") {
        response = await handlePostResume(req);
      } else if (pathname === "/api/onboarding/resume" && method === "DELETE") {
        response = await handleDeleteResume(req);
      }
      // Dashboard progress (today's tasks, ticks, topic mastery)
      else if (pathname === "/api/dashboard/progress" && method === "GET") {
        response = await handleGetDashboardProgress(req);
      } else if (pathname === "/api/dashboard/today" && method === "POST") {
        response = await handlePostDashboardToday(req);
      } else if (
        pathname.startsWith("/api/dashboard/tasks/") &&
        pathname.endsWith("/toggle") &&
        method === "POST"
      ) {
        const taskId = pathname.replace("/api/dashboard/tasks/", "").replace("/toggle", "");
        response = await handlePostDashboardTaskToggle(req, taskId);
      } else if (
        pathname.startsWith("/api/dashboard/topics/") &&
        pathname.endsWith("/done") &&
        method === "POST"
      ) {
        const slug = decodeURIComponent(pathname.slice("/api/dashboard/topics/".length, -"/done".length));
        response = await handlePostDashboardTopicDone(req, slug);
      } else if (
        pathname.startsWith("/api/dashboard/topics/") &&
        pathname.endsWith("/start") &&
        method === "POST"
      ) {
        const slug = decodeURIComponent(pathname.slice("/api/dashboard/topics/".length, -"/start".length));
        response = await handlePostDashboardTopicStart(req, slug);
      }
      // Preparation Plan Synthesis
      else if (pathname === "/api/plan/generate" && method === "POST") {
        response = await handlePostPlanGenerate(req);
      }
      // Practice Session Submission & Evaluation
      else if (
        (pathname === "/api/practice/session/submit" || pathname === "/api/practice/submit") &&
        method === "POST"
      ) {
        response = await handlePostPracticeSubmit(req);
      }
      // Mock Interview Start & End
      else if (pathname === "/api/mock-interview/session/start" && method === "POST") {
        response = await handlePostMockInterviewStart(req);
      } else if (pathname === "/api/mock-interview/session/end" && method === "POST") {
        response = await handlePostMockInterviewEnd(req);
      }
      // AI Diagnostic Assessment (Option 1)
      else if (pathname === "/api/ai-assessment/start" && method === "POST") {
        response = await handlePostAiAssessmentStart(req);
      } else if (pathname === "/api/ai-assessment/finish" && method === "POST") {
        response = await handlePostAiAssessmentFinish(req);
      }
      // Voice TTS Synthesis, STT Transcription & Config
      else if (pathname === "/api/voice/session/config" && method === "GET") {
        response = await handleGetVoiceSessionConfig(req);
      } else if (pathname === "/api/voice/session/interrupt" && method === "POST") {
        response = await handlePostVoiceInterrupt(req);
      } else if (pathname === "/api/voice/synthesize" && method === "POST") {
        response = await handlePostVoiceSynthesize(req);
      } else if (pathname === "/api/voice/transcribe" && method === "POST") {
        response = await handlePostVoiceTranscribe(req);
      }
      // Revision Queue Items
      else if (pathname === "/api/revision/items" && method === "GET") {
        response = await handleGetRevisionItems(req);
      } else if (
        (pathname === "/api/revision/items" || pathname === "/api/revision/item/recall") &&
        method === "POST"
      ) {
        response = await handlePostRevisionItems(req);
      }
      // Interactive Practice Turn Endpoint (Phase 5 - TASK-P5-02)
      else if (pathname === "/api/practice/session/turn" && method === "POST") {
        response = await handlePostPracticeSessionTurn(req);
      }
      // Evaluation Report Retrieval (/api/evaluation/:reportId)
      else if (pathname.startsWith("/api/evaluation/") && method === "GET") {
        const reportId = pathname.replace("/api/evaluation/", "").replace(/\/$/, "");
        response = await handleGetEvaluationReport(req, reportId);
      }
      // Public Curriculum Knowledge Graph Endpoints (Phase 3)
      else if (pathname === "/api/companies/focus" && method === "GET") {
        response = await handleGetCompanyFocus(req);
      } else if (pathname === "/api/curriculum/domains" && method === "GET") {
        response = await handleGetCurriculumDomains(req);
      } else if (pathname.startsWith("/api/curriculum/hierarchy/") && method === "GET") {
        const domainSlug = pathname.replace("/api/curriculum/hierarchy/", "").replace(/\/$/, "");
        response = await handleGetCurriculumHierarchy(req, domainSlug);
      } else if (pathname.startsWith("/api/curriculum/topic/") && pathname.endsWith("/lesson") && method === "GET") {
        const rawTopic = pathname.replace("/api/curriculum/topic/", "").replace("/lesson", "").replace(/\/$/, "");
        response = await handleGetTopicLesson(req, rawTopic);
      } else if (pathname.startsWith("/api/curriculum/topic/") && pathname.endsWith("/quick-check") && method === "GET") {
        const rawTopic = pathname.replace("/api/curriculum/topic/", "").replace("/quick-check", "").replace(/\/$/, "");
        response = await handleGetTopicQuickCheck(req, rawTopic);
      } else if (pathname.startsWith("/api/curriculum/topic/") && pathname.endsWith("/quick-check") && method === "POST") {
        const rawTopic = pathname.replace("/api/curriculum/topic/", "").replace("/quick-check", "").replace(/\/$/, "");
        response = await handlePostTopicQuickCheck(req, rawTopic);
      } else if (pathname.startsWith("/api/curriculum/topic/") && pathname.endsWith("/questions") && method === "GET") {
        const rawTopic = pathname.replace("/api/curriculum/topic/", "").replace("/questions", "").replace(/\/$/, "");
        const topicSlug = decodeURIComponent(rawTopic);
        response = await handleGetCurriculumTopicQuestions(req, topicSlug);
      } else if (pathname.startsWith("/api/curriculum/topic/") && method === "GET") {
        const rawTopic = pathname.replace("/api/curriculum/topic/", "").replace(/\/$/, "");
        const topicSlug = decodeURIComponent(rawTopic);
        response = await handleGetCurriculumTopicDetail(req, topicSlug);
      } else {
        response = ApiResponse.json(
          { error: "NOT_FOUND", path: pathname, method },
          { status: 404 }
        );
      }
    } catch (error) {
      console.error("Unhandled edge gateway error:", error);
      response = ApiResponse.json(
        {
          error: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Unknown error",
        },
        { status: 500 }
      );
    }

        return withCors(response, origin);
      },
      ctx?.waitUntil ? (p) => ctx.waitUntil!(p) : undefined
    );
  },
};

export default worker;
