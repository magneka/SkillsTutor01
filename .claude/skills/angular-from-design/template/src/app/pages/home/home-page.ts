import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { inject } from '@angular/core';
import { pageText } from '../../i18n/i18n';
import { ALL_PAGES } from '../../navigation';
import { config } from '../../theme/config';
import { Jumbotron } from '../../components/panels/jumbotron';
import { Panel } from '../../components/panels/panel';
import { Button } from '../../components/buttons/button';
import { GRID } from '../../components/grid/grid';
import nb from './nb.json';
import nn from './nn.json';
import en from './en.json';

@Component({ selector: 'ds-home-page', imports: [RouterLink, Jumbotron, Panel, Button, GRID], templateUrl: './home-page.html' })
export class HomePage {
  protected readonly t = pageText('home', { nb, nn, en });
  protected readonly brand = config.brand;
  protected readonly pages = ALL_PAGES;
  protected readonly router = inject(Router);
}
