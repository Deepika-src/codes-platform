import PublishedCourses from "../components/PublishedCourses";

export default function HomePage() {
  return (
    <>
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#38BDF8] text-[#0B1120] text-xs font-extrabold tracking-widest uppercase mb-5 shadow-sm">
            WELCOME TO CODES-PLATFORM
          </span>

          <h1 className="text-4xl md:text-6xl font-extrabold text-[#0B1120] dark:text-[#F8FAFC] leading-tight mb-6">
            Learn Today.
            <br />
            <span className="text-[#2563EB] dark:text-[#38BDF8]">Build Tomorrow.</span>
          </h1>

          <p className="text-lg text-[#0B1120]/80 dark:text-[#F8FAFC]/80 leading-relaxed mb-8 max-w-xl">
            Develop in-demand skills, explore practical courses and
            take the next step in your technology journey.
          </p>

          <div className="flex flex-wrap items-center gap-4 mb-10">
            <a
              href="#courses"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-xl hover:bg-[#172554] transition"
            >
              Explore Courses <span>→</span>
            </a>
            <a
              href="#about"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#38BDF8]/30 dark:bg-[#172554] text-[#0B1120] dark:text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-lg transition"
            >
              Discover More
            </a>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold tracking-widest text-[#0B1120]/70 dark:text-[#F8FAFC]/70 uppercase">
            <span className="w-8 h-0.5 bg-[#2563EB] dark:bg-[#38BDF8]" />
            LEARN <span className="text-[#2563EB] dark:text-[#38BDF8]">•</span> CODE <span className="text-[#2563EB] dark:text-[#38BDF8]">•</span> GROW
          </div>
        </div>

        <div className="flex justify-center">
          <div className="w-full max-w-md bg-[#0B1120] rounded-3xl p-6 shadow-2xl text-[#F8FAFC]">
            <div className="flex items-center gap-2 mb-4 pb-3">
              <span className="w-3 h-3 rounded-full bg-[#2563EB]" />
              <span className="w-3 h-3 rounded-full bg-[#38BDF8]" />
              <span className="w-3 h-3 rounded-full bg-[#F8FAFC]/40" />
              <span className="ml-auto text-xs font-mono text-[#38BDF8]">your-future.js</span>
            </div>
            <div className="font-mono text-sm space-y-2 text-[#F8FAFC]/90">
              <p><span className="text-[#38BDF8]/60 mr-3">01</span> <b className="text-[#38BDF8]">const</b> future = {"{"}</p>
              <p><span className="text-[#38BDF8]/60 mr-3">02</span> &nbsp; skills: <em className="text-[#38BDF8]">&quot;coding&quot;</em>,</p>
              <p><span className="text-[#38BDF8]/60 mr-3">03</span> &nbsp; mindset: <em className="text-[#38BDF8]">&quot;growth&quot;</em>,</p>
              <p><span className="text-[#38BDF8]/60 mr-3">04</span> &nbsp; dreams: <em className="text-[#38BDF8]">&quot;unlimited&quot;</em></p>
              <p><span className="text-[#38BDF8]/60 mr-3">05</span> {"}"};</p>
              <p className="text-[#38BDF8] font-semibold pt-2">✓ Ready to build!</p>
            </div>
            <div className="mt-6 pt-4 text-center text-xs font-bold tracking-widest text-[#38BDF8] uppercase">
              YOUR JOURNEY STARTS HERE
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#0B1120] text-[#F8FAFC] py-10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="p-4 rounded-2xl bg-[#F8FAFC]/5 shadow-md">
            <strong className="block text-xl font-extrabold text-[#38BDF8]">Learn</strong>
            <span className="text-sm text-[#F8FAFC]/80">At your own pace</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#F8FAFC]/5 shadow-md">
            <strong className="block text-xl font-extrabold text-[#38BDF8]">Practice</strong>
            <span className="text-sm text-[#F8FAFC]/80">Build real skills</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#F8FAFC]/5 shadow-md">
            <strong className="block text-xl font-extrabold text-[#38BDF8]">Grow</strong>
            <span className="text-sm text-[#F8FAFC]/80">Shape your future</span>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24" id="courses">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block px-4 py-1 rounded-full bg-[#38BDF8]/30 dark:bg-[#172554] text-[#0B1120] dark:text-[#38BDF8] text-xs font-extrabold tracking-widest uppercase mb-3 shadow-sm">
            EXPLORE YOUR POTENTIAL
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#0B1120] dark:text-[#F8FAFC] mb-3">
            Courses designed for <span className="text-[#2563EB] dark:text-[#38BDF8]">your growth.</span>
          </h2>
          <p className="text-[#0B1120]/75 dark:text-[#F8FAFC]/75">
            Start learning with topics that help turn your ideas into skills.
          </p>
        </div>

        <PublishedCourses />
      </section>

      <section className="bg-[#38BDF8]/20 dark:bg-[#172554]/60 py-16 md:py-20" id="about">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <span className="inline-block px-4 py-1 rounded-full bg-[#F8FAFC] dark:bg-[#0B1120] text-[#2563EB] dark:text-[#38BDF8] text-xs font-extrabold tracking-widest uppercase mb-4 shadow-sm">
            WHY CODES-PLATFORM?
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#0B1120] dark:text-[#F8FAFC] mb-4">
            Your learning journey, <span className="text-[#2563EB] dark:text-[#38BDF8]">your possibilities.</span>
          </h2>
          <p className="text-[#0B1120]/80 dark:text-[#F8FAFC]/80 text-lg leading-relaxed mb-8">
            A learning space built to help aspiring developers understand
            technology, strengthen their skills and keep moving forward.
          </p>
          <a
            href="#courses"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold shadow-md hover:shadow-xl hover:bg-[#172554] transition"
          >
            Start Exploring →
          </a>
        </div>
      </section>

      <footer className="bg-[#0B1120] text-[#F8FAFC] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <strong className="text-lg font-extrabold text-[#38BDF8]">CODES-PLATFORM</strong>
            <p className="text-sm text-[#F8FAFC]/75">Learn. Code. Grow.</p>
          </div>
          <span className="text-sm text-[#F8FAFC]/70">© 2026 CODES-PLATFORM. All rights reserved.</span>
        </div>
      </footer>
    </>
  );
}
