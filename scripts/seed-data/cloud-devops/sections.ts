/**
 * Cloud, DevOps & SRE learning layout: section → category → topics (in learning order).
 * Cloud Services & Architecture topics are provider-neutral; each maps to AWS, Azure and GCP services in its content.
 * Postgres owns this structure (the area's left menu reads it). Neo4j is not involved.
 * Applied with: npx tsx scripts/apply-curriculum-sections.ts --domain cloud-devops [--apply]
 *
 * Existing topics keep their id (OPS01-OPS35), so candidate progress and questions stay. Ids starting OPN are new.
 * Split topics keep their questions on the existing topic until they are re-mapped.
 */
import type { SectionLayout, TopicDef } from "../system-design/sections";

type Cat = { slug: string; name: string; topics: [id: string, title: string][] };
type Sec = { slug: string; name: string; description: string; level: TopicDef["difficulty"]; minutes: number; categories: Cat[] };

/** AWS (OPS36-OPS40), GCP (OPS41-OPS45) and Azure (OPS46-OPS50) topics stay in their old categories (hidden) until their questions are re-mapped. */
export const CLOUD_DEVOPS_KEEP_IN_PLACE = Array.from({ length: 15 }, (_, i) => `OPS${36 + i}`);

const SECTIONS: Sec[] = [
  {
    slug: "fundamentals",
    name: "Fundamentals",
    description: "DevOps and cloud foundations, Linux and networking.",
    level: "BEGINNER",
    minutes: 20,
    categories: [
      {
        slug: "devops-cloud-foundations",
        name: "DevOps & Cloud Foundations",
        topics: [
          ["OPN001", "Introduction to DevOps & SRE"],
          ["OPN002", "DevOps Culture & CALMS"],
          ["OPN003", "DORA Metrics"],
          ["OPN004", "Cloud Service Models: IaaS, PaaS & SaaS"],
          ["OPN005", "Cloud Deployment Models: Public, Private, Hybrid & Multi-Cloud"],
          ["OPN006", "Shared Responsibility Model"],
          ["OPN007", "Regions, Availability Zones & Edge Locations"],
          ["OPN008", "Virtualization & Hypervisors"],
        ],
      },
      {
        slug: "linux-systems",
        name: "Linux & Systems",
        topics: [
          ["OPN009", "Linux Fundamentals & the Shell"],
          ["OPN010", "Filesystem, Permissions & Users"],
          ["OPS01", "Linux Kernel & System Calls"],
          ["OPN011", "Namespaces & cgroups"],
          ["OPS02", "Process Management, Signals & systemd"],
          ["OPN012", "Package Management & Services"],
          ["OPN013", "Bash Scripting & Automation"],
          ["OPN014", "System Performance: CPU, Memory, Disk & I/O"],
          ["OPN015", "Linux Troubleshooting Tools: top, ps, lsof, strace, ss & tcpdump"],
        ],
      },
      {
        slug: "networking",
        name: "Networking",
        topics: [
          ["OPN016", "OSI & TCP/IP for DevOps"],
          ["OPN017", "IP Addressing, Subnetting & CIDR"],
          ["OPS03", "TCP Connection Lifecycle, UDP & Congestion Control"],
          ["OPS04", "Linux Packet Flow & Firewalls"],
          ["OPN018", "eBPF"],
          ["OPN019", "DNS Resolution & Records"],
          ["OPN020", "Load Balancing: L4 vs L7"],
          ["OPN021", "Proxies, Reverse Proxies & NAT"],
          ["OPN022", "TLS, Certificates & PKI"],
        ],
      },
    ],
  },
  {
    slug: "containers-kubernetes",
    name: "Containers & Kubernetes",
    description: "Containers, Kubernetes architecture, workloads, networking and storage.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "containers",
        name: "Containers",
        topics: [
          ["OPN023", "Containers vs Virtual Machines"],
          ["OPS05", "Container Runtimes: OCI, containerd & runc"],
          ["OPS06", "Dockerfile Engineering & Image Hardening"],
          ["OPN024", "Container Registries & Image Tagging"],
          ["OPN025", "Docker Networking & Volumes"],
          ["OPN026", "Docker Compose"],
        ],
      },
      {
        slug: "kubernetes-architecture",
        name: "Kubernetes Architecture",
        topics: [
          ["OPN027", "Kubernetes Fundamentals: Pods, ReplicaSets & Deployments"],
          ["OPS07", "Kubernetes Control Plane Architecture"],
          ["OPS08", "Pod Lifecycle, Probes, Eviction & QoS"],
          ["OPN028", "ConfigMaps, Secrets & Environment Configuration"],
          ["OPN029", "Namespaces, Labels & Resource Quotas"],
          ["OPN030", "Kubernetes High Availability & etcd Recovery"],
          ["OPN031", "Cluster Upgrades & Lifecycle Management"],
          ["OPN032", "Kubernetes Security & Pod Security Standards"],
        ],
      },
      {
        slug: "workloads-scheduling",
        name: "Workloads & Scheduling",
        topics: [
          ["OPS09", "Workload Autoscaling: HPA, VPA & KEDA"],
          ["OPN033", "Node Autoscaling: Cluster Autoscaler & Karpenter"],
          ["OPN034", "Scheduling, Affinity, Taints & Tolerations"],
          ["OPN035", "Jobs, CronJobs & DaemonSets"],
          ["OPN036", "Resource Requests, Limits & Right-Sizing"],
          ["OPN037", "Rolling Updates & Rollbacks"],
          ["OPN038", "Kubernetes Troubleshooting & Debugging"],
        ],
      },
      {
        slug: "kubernetes-networking",
        name: "Kubernetes Networking",
        topics: [
          ["OPS10", "Services, kube-proxy & CNI"],
          ["OPS11", "Ingress & Gateway API"],
          ["OPN039", "Service Mesh"],
          ["OPN040", "Network Policies"],
          ["OPN041", "Service Discovery & CoreDNS"],
          ["OPN042", "Multi-Cluster Networking"],
        ],
      },
      {
        slug: "storage-extensibility",
        name: "Storage & Extensibility",
        topics: [
          ["OPS12", "StatefulSets & Persistent Workloads"],
          ["OPS13", "Volume Snapshots"],
          ["OPN043", "Operators & Custom Resource Definitions"],
          ["OPN044", "Persistent Volumes, Storage Classes & CSI"],
          ["OPN045", "Helm Charts & Packaging"],
          ["OPN046", "Kustomize & Manifest Management"],
        ],
      },
    ],
  },
  {
    slug: "infrastructure-as-code",
    name: "Infrastructure as Code",
    description: "Terraform, OpenTofu, Pulumi and configuration management.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "iac-terraform",
        name: "IaC & Terraform",
        topics: [
          ["OPN047", "IaC Principles: Declarative vs Imperative"],
          ["OPS14", "Terraform Core"],
          ["OPN048", "OpenTofu Concepts"],
          ["OPS15", "Terraform State, Imports & Drift"],
          ["OPN049", "Remote Backends & State Locking"],
          ["OPN050", "Dependency Graph & Resource Lifecycle"],
          ["OPS16", "Terraform Modules & Terragrunt"],
          ["OPN051", "IaC Secrets Management"],
          ["OPN052", "IaC Testing & Policy Checks"],
          ["OPN053", "Pulumi & Programming-Based IaC"],
          ["OPN054", "Native vs Cross-Platform IaC"],
        ],
      },
      {
        slug: "configuration-management",
        name: "Configuration Management",
        topics: [
          ["OPN055", "Ansible, Chef & Puppet"],
          ["OPN056", "Immutable vs Mutable Infrastructure"],
          ["OPN057", "Golden Images & Packer"],
        ],
      },
    ],
  },
  {
    slug: "cicd-delivery",
    name: "CI/CD & Delivery",
    description: "Continuous integration, delivery and GitOps.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "continuous-integration",
        name: "Continuous Integration",
        topics: [
          ["OPS19", "CI Pipelines: GitHub Actions, Parallelization & Caching"],
          ["OPN058", "Branching Strategies & Trunk-Based Development"],
          ["OPN059", "Build Artifacts, Repositories & Promotion"],
          ["OPN060", "Test Automation in Pipelines"],
          ["OPN061", "Jenkins, GitLab CI & CI Tool Comparison"],
          ["OPN062", "Pipeline Security, Secrets & Permissions"],
        ],
      },
      {
        slug: "continuous-delivery",
        name: "Continuous Delivery",
        topics: [
          ["OPN063", "Continuous Delivery vs Continuous Deployment"],
          ["OPS20", "Progressive Delivery: Canary, Blue-Green & Argo Rollouts"],
          ["OPN064", "Feature Flags & Dark Launches"],
          ["OPN065", "Database Migrations in Pipelines"],
          ["OPN066", "Release Management & Rollback"],
        ],
      },
      {
        slug: "gitops",
        name: "GitOps",
        topics: [
          ["OPS17", "GitOps Core: Argo CD & Flux"],
          ["OPS18", "Advanced GitOps: ApplicationSets & Multi-Cluster"],
          ["OPN067", "Environment Promotion Strategies"],
        ],
      },
    ],
  },
  {
    slug: "cloud-services-architecture",
    name: "Cloud Services & Architecture",
    description: "Provider-neutral cloud competencies, each mapped to AWS, Azure and GCP services.",
    level: "INTERMEDIATE",
    minutes: 25,
    categories: [
      {
        slug: "cloud-compute",
        name: "Compute",
        topics: [
          ["OPN068", "Virtual Machines & Instance Types"],
          ["OPN069", "Compute Autoscaling"],
          ["OPN070", "Spot & Preemptible Instances"],
          ["OPN071", "Serverless Functions"],
          ["OPN072", "Managed Containers"],
          ["OPN073", "Managed Kubernetes"],
          ["OPN074", "Container Registry"],
          ["OPN075", "Compute Selection & Trade-offs"],
        ],
      },
      {
        slug: "cloud-storage-databases",
        name: "Storage & Databases",
        topics: [
          ["OPN076", "Object Storage"],
          ["OPN077", "Block Storage"],
          ["OPN078", "File Storage"],
          ["OPN079", "Managed Relational Databases"],
          ["OPN080", "Managed NoSQL Databases"],
          ["OPN081", "Managed Caching"],
          ["OPN082", "Backups, Snapshots & Lifecycle Policies"],
          ["OPN083", "Storage & Database Selection"],
        ],
      },
      {
        slug: "cloud-networking",
        name: "Networking & Content Delivery",
        topics: [
          ["OPN084", "Virtual Networks & Subnets"],
          ["OPN085", "Routing, NAT & Transit Gateways"],
          ["OPN086", "Cloud Network Security & Firewalls"],
          ["OPN087", "Private Endpoints & Service Access"],
          ["OPN088", "Cloud DNS"],
          ["OPN089", "CDN & Edge Delivery"],
          ["OPN090", "Cloud Load Balancers & Global Traffic"],
          ["OPN091", "VPN, Peering & Dedicated Connectivity"],
          ["OPN092", "API Gateway & API Management"],
        ],
      },
      {
        slug: "application-integration",
        name: "Application Integration",
        topics: [
          ["OPN093", "Message Queues"],
          ["OPN094", "Publish-Subscribe Messaging"],
          ["OPN095", "Event Routing"],
          ["OPN096", "Workflow Orchestration"],
        ],
      },
      {
        slug: "architecture-patterns",
        name: "Architecture Patterns",
        topics: [
          ["OPN097", "Cloud Architecture Principles & Trade-offs"],
          ["OPN098", "High Availability & Multi-Zone Design"],
          ["OPN099", "Multi-Region & Multi-Cloud Architecture"],
          ["OPN100", "Landing Zones & Resource Organization"],
          ["OPN101", "Cloud Resource Quotas & Service Limits"],
          ["OPN102", "Cloud Migration Strategies"],
        ],
      },
    ],
  },
  {
    slug: "observability-sre",
    name: "Observability & SRE",
    description: "Observability, reliability engineering, incidents and resilience.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "observability",
        name: "Observability",
        topics: [
          ["OPN103", "Observability Fundamentals: Metrics, Logs & Traces"],
          ["OPN104", "Golden Signals, RED & USE Methods"],
          ["OPS23", "Prometheus & PromQL"],
          ["OPS24", "Distributed Tracing"],
          ["OPN105", "OpenTelemetry"],
          ["OPS25", "Centralized Logging & Telemetry Cost"],
          ["OPN106", "Dashboards with Grafana"],
          ["OPN107", "Alerting Strategy & Alert Fatigue"],
          ["OPN108", "SLO Burn-Rate Alerting"],
        ],
      },
      {
        slug: "site-reliability-engineering",
        name: "Site Reliability Engineering",
        topics: [
          ["OPN109", "SRE Principles & Toil Reduction"],
          ["OPS26", "SLIs, SLOs, SLAs & Error Budgets"],
          ["OPN110", "Availability Calculations & Reliability Trade-offs"],
          ["OPN111", "Capacity Planning"],
          ["OPN112", "Production Readiness Reviews"],
          ["OPN113", "Runbooks & Operational Automation"],
        ],
      },
      {
        slug: "incident-management",
        name: "Incident Management",
        topics: [
          ["OPS27", "Incident Management & On-Call"],
          ["OPS28", "Blameless Post-Mortems & Root Cause Analysis"],
          ["OPN114", "Escalation Policies & On-Call Health"],
          ["OPN115", "Distributed System Troubleshooting"],
        ],
      },
      {
        slug: "resilience-dr",
        name: "Resilience & Disaster Recovery",
        topics: [
          ["OPS29", "Chaos Engineering"],
          ["OPS30", "Disaster Recovery: RPO, RTO & Failover"],
          ["OPN116", "Backup & Restore Testing"],
          ["OPN117", "Business Continuity Planning"],
        ],
      },
    ],
  },
  {
    slug: "security-governance",
    name: "Security & Governance",
    description: "Identity, secrets, supply chain, policy and compliance.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "identity-access",
        name: "Identity & Access",
        topics: [
          ["OPS31", "Cloud IAM: RBAC, ABAC & Least Privilege"],
          ["OPS33", "Workload Identity & Zero Trust"],
          ["OPN118", "Kubernetes RBAC & Service Accounts"],
          ["OPN119", "SSO & Federated Access"],
        ],
      },
      {
        slug: "secrets-encryption",
        name: "Secrets & Encryption",
        topics: [
          ["OPS32", "Secrets Management: Vault, KMS & Rotation"],
          ["OPN120", "Encryption at Rest & in Transit"],
          ["OPN121", "Certificate Management & cert-manager"],
        ],
      },
      {
        slug: "supply-chain-policy",
        name: "Supply Chain & Policy",
        topics: [
          ["OPS21", "SBOM & Artifact Signing"],
          ["OPN122", "SLSA & Build Provenance"],
          ["OPS22", "Admission Controllers & Policy-as-Code"],
          ["OPN123", "Container Image Scanning"],
          ["OPN124", "DevSecOps: Shifting Security Left"],
          ["OPN125", "Runtime Security & Threat Detection"],
        ],
      },
      {
        slug: "compliance-governance",
        name: "Compliance & Governance",
        topics: [
          ["OPN126", "Compliance Frameworks: SOC 2, ISO 27001 & HIPAA"],
          ["OPN127", "Audit Logging & Cloud Governance"],
          ["OPN128", "Cloud Security Posture Management"],
          ["OPN129", "Vulnerability & Patch Management"],
          ["OPN130", "Network Segmentation & Defense in Depth"],
        ],
      },
    ],
  },
  {
    slug: "platform-finops",
    name: "Platform Engineering & FinOps",
    description: "Internal developer platforms and cloud cost management.",
    level: "ADVANCED",
    minutes: 25,
    categories: [
      {
        slug: "platform-engineering",
        name: "Platform Engineering",
        topics: [
          ["OPS34", "Platform Engineering & Internal Developer Platforms"],
          ["OPN131", "Developer Portals & Software Catalogs"],
          ["OPN132", "Golden Paths, Self-Service & Platform APIs"],
          ["OPN133", "Developer Experience Metrics"],
          ["OPN134", "Multi-Tenancy in Shared Platforms"],
        ],
      },
      {
        slug: "finops",
        name: "FinOps",
        topics: [
          ["OPS35", "Cloud FinOps & Cost Optimization"],
          ["OPN135", "Tagging, Cost Allocation & Showback"],
          ["OPN136", "Cloud Pricing & Commitment Models"],
          ["OPN137", "Kubernetes Cost Optimization"],
          ["OPN138", "Cloud Budgets, Forecasting & Anomaly Detection"],
          ["OPN139", "Cloud Unit Economics & Resource Utilization"],
        ],
      },
    ],
  },
  {
    slug: "practice",
    name: "Practice",
    description: "Hands-on, troubleshooting and architecture problems. Cloud scenarios show AWS, Azure and GCP versions inside.",
    level: "INTERMEDIATE",
    minutes: 45,
    categories: [
      {
        slug: "easy",
        name: "Easy",
        topics: [
          ["OPN140", "Write a Production Dockerfile"],
          ["OPN141", "Bash Script for Log Rotation"],
          ["OPN142", "CI Pipeline for a Web Application"],
          ["OPN143", "Deploy an Application to Kubernetes"],
          ["OPN144", "Configure Nginx as a Reverse Proxy"],
          ["OPN145", "Provision a Virtual Network with Terraform"],
          ["OPN146", "Prometheus & Grafana Monitoring Setup"],
          ["OPN147", "Debug a CrashLoopBackOff Pod"],
          ["OPN148", "Configure HTTPS with Let's Encrypt"],
          ["OPN149", "Create a Helm Chart"],
          ["OPN150", "Troubleshoot Linux CPU, Memory & Disk Issues"],
          ["OPN151", "Debug DNS & Network Connectivity"],
          ["OPN152", "Configure Kubernetes ConfigMaps & Secrets"],
          ["OPN153", "Configure Docker Networking & Persistent Volumes"],
          ["OPN154", "Configure a CI Pipeline with Automated Testing"],
          ["OPN155", "Cloud Static Website Deployment"],
          ["OPN156", "Cloud Web Application Deployment"],
          ["OPN157", "Cloud Serverless REST API"],
          ["OPN158", "Cloud Identity & Least-Privilege Access"],
          ["OPN159", "Cloud Application Monitoring"],
        ],
      },
      {
        slug: "medium",
        name: "Medium",
        topics: [
          ["OPN160", "Blue-Green Deployment Pipeline"],
          ["OPN161", "GitOps Setup with Argo CD"],
          ["OPN162", "Autoscale a Service on Kubernetes"],
          ["OPN163", "Centralized Logging Stack"],
          ["OPN164", "SLOs & Burn-Rate Alerts"],
          ["OPN165", "Secrets Management with Vault"],
          ["OPN166", "Reusable Terraform Module Library"],
          ["OPN167", "Zero-Downtime Database Migration"],
          ["OPN168", "Debug High Latency in Production"],
          ["OPN169", "Multi-Environment Promotion Pipeline"],
          ["OPN170", "Troubleshoot Kubernetes Networking & DNS"],
          ["OPN171", "Recover Terraform State & Resolve Drift"],
          ["OPN172", "Implement Kubernetes RBAC & Network Policies"],
          ["OPN173", "Distributed Tracing with OpenTelemetry"],
          ["OPN174", "Automated Deployment Rollback"],
          ["OPN175", "Cloud Scalable Web Application"],
          ["OPN176", "Cloud Asynchronous Processing System"],
          ["OPN177", "Secure Cloud Network"],
          ["OPN178", "Cloud Containerized Application Deployment"],
          ["OPN179", "Cloud Event-Driven File Processing"],
        ],
      },
      {
        slug: "hard",
        name: "Hard",
        topics: [
          ["OPN180", "Multi-Region Active-Active Architecture"],
          ["OPN181", "Disaster Recovery Plan & Failover Drill"],
          ["OPN182", "Build an Internal Developer Platform"],
          ["OPN183", "Multi-Cluster Kubernetes Fleet"],
          ["OPN184", "Secure Software Supply Chain Pipeline"],
          ["OPN185", "Incident Response Simulation (SEV-1)"],
          ["OPN186", "Optimize a Large Cloud Infrastructure Bill"],
          ["OPN187", "Zero Trust Network for Microservices"],
          ["OPN188", "Kubernetes Platform for 100+ Teams"],
          ["OPN189", "Migrate a Monolith to Kubernetes"],
          ["OPN190", "Design a Highly Available CI/CD Platform"],
          ["OPN191", "Troubleshoot a Cascading Production Failure"],
          ["OPN192", "Zero-Downtime Kubernetes Cluster Upgrade"],
          ["OPN193", "Multi-Tenant Observability Platform"],
          ["OPN194", "Secure Multi-Environment Cloud Architecture"],
          ["OPN195", "Cloud Highly Available Three-Tier Architecture"],
          ["OPN196", "Cloud Multi-Region Disaster Recovery"],
          ["OPN197", "Cloud Secure Resource Organization"],
          ["OPN198", "Cloud Distributed Application Troubleshooting"],
          ["OPN199", "Cloud Architecture & Cost Optimization"],
        ],
      },
    ],
  },
];

export const CLOUD_DEVOPS_SECTIONS: SectionLayout[] = SECTIONS.map((s) => ({
  slug: s.slug,
  name: s.name,
  description: s.description,
  categories: s.categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: "",
    showLabel: true,
    topicIds: c.topics.map(([id]) => id),
  })),
}));

/** Title for every topic; difficulty and minutes are only used when a topic is created. */
export const CLOUD_DEVOPS_TOPICS: Record<string, TopicDef> = Object.fromEntries(
  SECTIONS.flatMap((s) =>
    s.categories.flatMap((c) =>
      c.topics.map(([id, title]) => [id, { title, difficulty: s.level, durationMin: s.minutes }] as const),
    ),
  ),
);
