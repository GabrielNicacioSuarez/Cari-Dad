import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { EditorialPhoto } from "../../shared/editorial-photo";
import { stories } from "../../content/editorial";
@Component({
  imports: [RouterLink, EditorialPhoto],
  templateUrl: "./home.html",
})
export class Home {
  hero = stories[0];
  featured = [stories[0], stories[1], stories[6]];
}
