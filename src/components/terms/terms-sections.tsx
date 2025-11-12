'use client'

import { FileText, Shield, Users, AlertTriangle, Scale, Lock } from 'lucide-react'
import TermsSection from './terms-section'

export default function TermsSections() {
  return (
    <div className="space-y-8">
      {/* Important Notice */}
      <div className="p-6 border border-primary/30 bg-primary/5 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-primary mt-1 flex-shrink-0" />
          <div>
            <h3 className="text-foreground font-semibold mb-2">Important Notice</h3>
            <p className="text-muted-foreground leading-relaxed">
              <strong>PLEASE NOTE THAT YOUR USE OF AND ACCESS TO OUR SERVICES (DEFINED BELOW) ARE SUBJECT TO THE FOLLOWING TERMS; 
              IF YOU DO NOT AGREE TO ALL OF THE FOLLOWING, YOU MAY NOT USE OR ACCESS THE SERVICES IN ANY MANNER.</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Terms of Use */}
      <TermsSection title="Terms of Use" icon={FileText}>
        <div className="prose prose-invert max-w-none">
          <p className="text-muted-foreground leading-relaxed">
            Welcome to MachineHack. Please read on to learn the rules and restrictions that govern your use of our website(s), 
            products, services, and applications (the &quot;Services&quot;). If you have any questions, comments, or concerns regarding 
            these terms or the Services, please contact us.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            These Terms of Use (the &quot;Terms&quot;) are a binding contract between you and Analytics India Magazine Pvt Ltd. (&quot;MachineHack,&quot; 
            &quot;we&quot; and &quot;us&quot;). You must agree to and accept all of the Terms, or you don&apos;t have the right to use the Services. 
            Your use of the Services in any way means that you agree to all of these Terms, and these Terms will remain in effect 
            while you use the Services. These Terms include the provisions in this document, as well as those in the Privacy Policy.
          </p>
        </div>
      </TermsSection>

      {/* Changes to Terms */}
      <TermsSection title="Will these Terms ever change?" icon={AlertTriangle}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            We are constantly trying to improve our Services, so these Terms may need to change along with the Services. 
            We reserve the right to change the Terms at any time, but if we do, we will bring it to your attention by placing 
            a notice on the MachineHack website, by sending you an email, or by some other means.
          </p>
        </div>
      </TermsSection>

      {/* Privacy */}
      <TermsSection title="What about my privacy?" icon={Shield}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            MachineHack takes the privacy of its users very seriously. For the current MachineHack Privacy Policy, 
            please <a href="/privacy" className="text-primary hover:text-primary/80 transition-colors">click here</a>.
          </p>
        </div>
      </TermsSection>

      {/* Basics of Using MachineHack */}
      <TermsSection title="What are the basics of using MachineHack?" icon={Users}>
        <div className="space-y-4">
          <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
            <li>You may be required to sign up for an account and select a password and username (&quot;MachineHack User ID&quot;).</li>
            <li>You may not transfer your account to anyone else without our prior written permission.</li>
            <li>You represent and warrant that you are of legal age to form a binding contract.</li>
            <li>You will only use the Services for your own internal, personal, non-commercial use.</li>
            <li>You will not share your account or password with anyone.</li>
          </ul>
        </div>
      </TermsSection>

      {/* Service Restrictions */}
      <TermsSection title="Your use of the Services is subject to the following additional restrictions:" icon={Lock}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            You agree not to:
          </p>
          <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
            <li>Infringe or violate the intellectual property rights or any other rights of anyone else.</li>
            <li>Violate any law or regulation.</li>
            <li>Post harmful, fraudulent, deceptive, threatening, harassing, defamatory, or obscene content.</li>
            <li>Jeopardize the security of your account or others&apos; accounts.</li>
            <li>Attempt to obtain passwords or security information from other users.</li>
            <li>Run spam or auto-responders on the Services.</li>
            <li>Scrape or crawl any page or data from the Services.</li>
            <li>Reverse engineer or attempt to obtain the source code of the Services.</li>
          </ol>
        </div>
      </TermsSection>

      {/* Rights in MachineHack */}
      <TermsSection title="What are my rights in MachineHack?" icon={FileText}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            The materials displayed or performed on the Services, including text, graphics, data, articles, photos, and illustrations 
            (the &quot;Content&quot;), are protected by copyright and intellectual property laws. You may not use, copy, reproduce, modify, 
            or distribute any Content not owned by you without prior consent.
          </p>
        </div>
      </TermsSection>

      {/* Responsibility */}
      <TermsSection title="Who is responsible for what I see and do on the Services?" icon={Users}>
        <div className="space-y-4">
          <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
            <li>Any content publicly posted or privately transmitted is the sole responsibility of the person from whom such content originated.</li>
            <li>You are responsible for all Content you contribute to the Services.</li>
            <li>The Services may contain links to third-party websites or services not controlled by MachineHack.</li>
          </ul>
        </div>
      </TermsSection>

      {/* Competitions */}
      <TermsSection title="Competitions on MachineHack" icon={FileText}>
        <div className="space-y-4">
          <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
            <li>Competitions are subject to separate Competition Rules established by the Host User.</li>
            <li>Participant Users may collaborate as a team, but each member must confirm team membership.</li>
            <li>MachineHack may disqualify users or remove Competitions if they violate these Terms.</li>
          </ul>
        </div>
      </TermsSection>

      {/* Licenses */}
      <TermsSection title="Do I have to grant any licenses to MachineHack or other users?" icon={Scale}>
        <div className="space-y-4">
          <div>
            <h4 className="text-foreground font-semibold mb-2">User Submissions</h4>
            <p className="text-muted-foreground leading-relaxed">
              You grant MachineHack a license to display, modify, and distribute your submissions for the purpose of operating the Services.
            </p>
          </div>
          <div>
            <h4 className="text-foreground font-semibold mb-2">Competition Entries</h4>
            <p className="text-muted-foreground leading-relaxed">
              You grant MachineHack and Host Users limited rights to evaluate and use your entries as per Competition Rules.
            </p>
          </div>
        </div>
      </TermsSection>

      {/* Service Changes */}
      <TermsSection title="Will MachineHack ever change the Services?" icon={AlertTriangle}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            We may suspend, discontinue, or modify any part of the Services at any time. We reserve the right to remove 
            any Content from the Services without notice.
          </p>
        </div>
      </TermsSection>

      {/* Cost */}
      <TermsSection title="Does MachineHack cost anything?" icon={Scale}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            The Services may be free or charge a fee. If you are using a free version, we will notify you before any fee-based Services begin.
          </p>
        </div>
      </TermsSection>

      {/* Stopping Use */}
      <TermsSection title="What if I want to stop using MachineHack?" icon={Users}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            You may stop using the Services at any time, but if you are hosting active Competitions, you should complete them first. 
            MachineHack may terminate your account for any reason, including breach of these Terms.
          </p>
        </div>
      </TermsSection>

      {/* Additional Information */}
      <TermsSection title="What else do I need to know?" icon={AlertTriangle}>
        <div className="space-y-6">
          <div>
            <h4 className="text-foreground font-semibold mb-2">Warranty Disclaimer</h4>
            <p className="text-muted-foreground leading-relaxed">
              The Services are provided &quot;AS IS&quot; without warranties of any kind.
            </p>
          </div>
          <div>
            <h4 className="text-foreground font-semibold mb-2">Limitation of Liability</h4>
            <p className="text-muted-foreground leading-relaxed">
              MachineHack will not be liable for indirect, special, or consequential damages.
            </p>
          </div>
          <div>
            <h4 className="text-foreground font-semibold mb-2">Indemnity</h4>
            <p className="text-muted-foreground leading-relaxed">
              You agree to defend and indemnify MachineHack against third-party claims related to your use of the Services.
            </p>
          </div>
          <div>
            <h4 className="text-foreground font-semibold mb-2">Governing Law</h4>
            <p className="text-muted-foreground leading-relaxed">
              Disputes will be governed by the laws of Bengaluru, India.
            </p>
          </div>
        </div>
      </TermsSection>

      {/* About Terms */}
      <TermsSection title="About these Terms" icon={FileText}>
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            These terms control the relationship between MachineHack and you. They do not create any third-party beneficiary rights. 
            If any term is unenforceable, the rest remain valid. Disputes will be resolved in the state courts of Bengaluru, India.
          </p>
        </div>
      </TermsSection>
    </div>
  )
}

