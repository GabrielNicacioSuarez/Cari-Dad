import { Component, computed, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { EditorialPhoto } from "../../shared/editorial-photo";
import { stories, departments, REVIEWED } from "../../content/editorial";
@Component({
  imports: [FormsModule, RouterLink, EditorialPhoto],
  templateUrl: "./news.html",
})
export class News {
  departments = departments;
  reviewed = REVIEWED;
  region = signal("");
  kind = signal("");
  filtered = computed(() =>
    stories.filter(
      (s) =>
        (!this.region() || s.departments.includes(this.region())) &&
        (!this.kind() || s.category === this.kind()),
    ),
  );
}
