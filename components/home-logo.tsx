import Image from 'next/image';

export function AgentEmblem() {
  return <span className="agent-emblem">
    <Image src="/ai-agent.png" alt="" width={738} height={1600} sizes="56px" loading="eager"/>
  </span>;
}

export function HomeLogo() {
  return <span className="invo-wordmark"><AgentEmblem/>AI AGENT</span>;
}
