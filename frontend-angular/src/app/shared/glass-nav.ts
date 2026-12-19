import {
  AfterViewInit,
  Directive,
  ElementRef,
  inject,
  OnDestroy,
} from "@angular/core";

@Directive({
  selector: "header[cdGlassNav]",
  host: {
    "(window:scroll)": "scroll()",
    "(pointerover)": "point($event)",
    "(pointerleave)": "reset()",
    "(focusin)": "focus($event)",
    "(focusout)": "schedule()",
    "(keydown.escape)": "close(true)",
    "(document:pointerdown)": "outside($event)",
  },
})
export class GlassNav implements AfterViewInit, OnDestroy {
  private header: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;
  private nav!: HTMLElement;
  private resize?: ResizeObserver;
  private observer?: MutationObserver;
  private hover: HTMLElement | null = null;
  private frame = 0;

  ngAfterViewInit() {
    this.nav = this.header.querySelector("#main-navigation")!;
    this.resize = new ResizeObserver(() => this.schedule());
    this.resize.observe(this.nav);
    this.nav
      .querySelectorAll("a")
      .forEach((link) => this.resize!.observe(link));
    this.observer = new MutationObserver(() => this.schedule());
    this.observer.observe(this.nav, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class"],
    });
    this.scroll();
    this.schedule();
  }
  scroll() {
    this.header.classList.toggle("floating", window.scrollY > 42);
  }
  point(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    this.hover = (event.target as HTMLElement).closest("#main-navigation a");
    this.schedule();
  }
  focus(event: FocusEvent) {
    this.reset();
    if (!this.header.contains(event.target as Node)) this.close(false);
  }
  reset() {
    this.hover = null;
    this.schedule();
  }
  schedule() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const link =
        this.hover ??
        this.nav.querySelector<HTMLElement>("a:focus-visible") ??
        this.nav.querySelector<HTMLElement>("a.active");
      const style = this.nav.style;
      style.setProperty("--indicator", link?.offsetWidth ? "1" : "0");
      if (!link?.offsetWidth) return;
      style.setProperty("--left", link.offsetLeft + "px");
      style.setProperty("--width", link.offsetWidth + "px");
    });
  }
  outside(event: PointerEvent) {
    if (!this.header.contains(event.target as Node)) this.close(false);
  }
  close(restore: boolean) {
    const button = this.header.querySelector<HTMLButtonElement>(
      '.cd-menu[aria-expanded="true"]',
    );
    if (button) {
      button.click();
      if (restore) button.focus();
    }
  }
  ngOnDestroy() {
    cancelAnimationFrame(this.frame);
    this.resize?.disconnect();
    this.observer?.disconnect();
  }
}
