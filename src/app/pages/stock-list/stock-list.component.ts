import { Component, inject, signal,computed } from "@angular/core";
import { ToolApi } from "../../services/tool-api.service";
import { TranslatePipe } from '@ngx-translate/core';
import { Tool } from "../../models/tool";
import { ToolName } from "../../enums/tool-name";
import { Category } from "../../enums/category";
import { CartService } from "../../services/cart.service";
import { Cart } from '../../components/cart/cart.component';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  imports: [TranslatePipe, Cart],
  selector: "app-stock-list",
  styleUrl: "./stock-list.component.scss",
  templateUrl: "./stock-list.component.html",
})
export class StockList {
  private readonly toolApi = inject(ToolApi);
  protected readonly tools = signal<Tool[]>([]);
  protected readonly message = signal<string | null>(null);
  protected readonly filterCategory = signal<Category | null>(null);
  protected readonly filterTool = signal<ToolName|null>(null);
  protected readonly categories = Object.values(Category);
  protected readonly toolNames =Object.values(ToolName);
  protected readonly cartService = inject(CartService);
  constructor() {
  this.loadTools();
}

  protected loadTools(): void {
  this.toolApi.getTools().subscribe({
    next: (response) => this.tools.set(response),
    error: (err: HttpErrorResponse) => {
      if (err.status === 0) {
        this.message.set('ERRORS.SERVER_UNAVAILABLE');
      } else {
        this.message.set('ERRORS.GENERIC');
      }
    },
  });
}
  protected increaseStock(id: string, quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 1) {
    return;
  }
  this.toolApi.addStock(id, quantity).subscribe({
  next: () => {
    this.message.set(null);
    this.loadTools();
  },
  error: (err: HttpErrorResponse) => {
    if (err.status === 0) {
      this.message.set('ERRORS.SERVER_UNAVAILABLE');
    } else if (err.status === 404) {
      this.message.set('ERRORS.NOT_FOUND');
      this.loadTools();
    } else {
      this.message.set('ERRORS.GENERIC');
    }
  },
});
  
  }
  protected removeTool(id:string):void{
    this.toolApi.deleteTool(id).subscribe({
      next: () => {
        this.message.set(null);
      this.loadTools();
    },
    error: (err: HttpErrorResponse) => {
      if (err.status === 409) {
          this.message.set('ERRORS.STOCK_NOT_EMPTY');
      } else if (err.status === 0) {
          this.message.set('ERRORS.SERVER_UNAVAILABLE');
      } else if (err.status === 404) {
        this.message.set('ERRORS.NOT_FOUND');
        this.loadTools();
      } else {
        this.message.set('ERRORS.GENERIC');
      }
    },
    });
  }
  protected readonly filteredTools = computed(() =>{
    const category = this.filterCategory();
    const tool = this.filterTool();
    return this.tools().filter((item) =>(!category || item.category === category) && (!tool || item.name === tool));
  })
  protected onFilterCategoryChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  this.filterCategory.set(value as Category);
  }
  protected onFilterToolChange(event:Event):void{
    const value = (event.target as HTMLSelectElement).value;
    this.filterTool.set(value as ToolName);
  }
  protected addToCart(tool: Tool, quantity: number): void{
    if (!Number.isInteger(quantity) || quantity < 1 ) {
      return;

  }
  const inCart = this.cartService.items().find((item) => item.toolId === tool.id)?.quantity ?? 0;
  if ( inCart + quantity > tool.stock) {
    this.message.set('ERRORS.INSUFFICIENT_STOCK');
    return;
  }
  this.message.set(null);
  this.cartService.add(tool, quantity);
}

}
