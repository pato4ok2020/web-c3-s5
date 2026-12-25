from pathlib import Path

ROOT = Path(".")


def replace_exact(rel_path: str, old: str, new: str) -> None:
    path = ROOT / rel_path
    content = path.read_text(encoding="utf-8")
    if new in content:
        print(f"[SKIP] {rel_path}: изменение уже применено")
        return
    if old not in content:
        raise RuntimeError(f"[ERROR] {rel_path}: не найден ожидаемый фрагмент:\n{old}")
    updated = content.replace(old, new, 1)
    path.write_text(updated, encoding="utf-8")
    print(f"[OK]   {rel_path}")


def main() -> None:
    # 1. GET / — добавить type: String в Swagger
    replace_exact(
        "src/app.controller.ts",
        "@ApiResponse({ status: 200, description: 'Сервис работает' })",
        "@ApiResponse({ status: 200, description: 'Сервис работает', type: String })",
    )

    # 2. Swagger 400 на эндпоинтах с UuidPipe / OptionalUuidPipe
    replace_exact(
        "src/modules/company/company.controller.ts",
        "  @ApiResponse({ status: 200, description: 'Информация о компании', type: CompanyResponse })\n"
        "  @ApiResponse({ status: 404, schema: errorSchema(404, 'Компания не найдена'), description: 'Компания не найдена' })",
        "  @ApiResponse({ status: 200, description: 'Информация о компании', type: CompanyResponse })\n"
        "  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })\n"
        "  @ApiResponse({ status: 404, schema: errorSchema(404, 'Компания не найдена'), description: 'Компания не найдена' })",
    )

    replace_exact(
        "src/modules/product/product.controller.ts",
        "  @ApiResponse({ status: 200, description: 'Список товаров', type: ProductWithCompanyResponse, isArray: true })\n"
        "  findAll(",
        "  @ApiResponse({ status: 200, description: 'Список товаров', type: ProductWithCompanyResponse, isArray: true })\n"
        "  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })\n"
        "  findAll(",
    )

    replace_exact(
        "src/modules/product/product.controller.ts",
        "  @ApiResponse({\n"
        "    status: 200,\n"
        "    description:\n"
        "      'Товар удалён или снят с продажи (если есть в оформленных заказах)',\n"
        "    type: ProductResponse,\n"
        "  })\n"
        "  @ApiResponse({\n"
        "    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),",
        "  @ApiResponse({\n"
        "    status: 200,\n"
        "    description:\n"
        "      'Товар удалён или снят с продажи (если есть в оформленных заказах)',\n"
        "    type: ProductResponse,\n"
        "  })\n"
        "  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })\n"
        "  @ApiResponse({\n"
        "    status: 401, schema: errorSchema(401, 'Неверный/просроченный токен или пользователь не найден'),",
    )

    replace_exact(
        "src/modules/order/order.controller.ts",
        "  @Delete('cart/position/:id')\n"
        "  @ApiOperation({ summary: 'Удаление позиции из корзины (CLIENT)' })\n"
        "  @ApiResponse({ status: 200, description: 'Позиция удалена из корзины', type: OrderPositionResponse })\n"
        "  @ApiResponse({\n"
        "    status: 401,",
        "  @Delete('cart/position/:id')\n"
        "  @ApiOperation({ summary: 'Удаление позиции из корзины (CLIENT)' })\n"
        "  @ApiResponse({ status: 200, description: 'Позиция удалена из корзины', type: OrderPositionResponse })\n"
        "  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })\n"
        "  @ApiResponse({\n"
        "    status: 401,",
    )

    replace_exact(
        "src/modules/review/review.controller.ts",
        "  @Get('company/:companyId/review')\n"
        "  @ApiOperation({ summary: 'Просмотр отзывов о компании' })\n"
        "  @ApiResponse({ status: 200, description: 'Список отзывов о компании', type: ReviewWithClientResponse, isArray: true })\n"
        "  findByCompany(",
        "  @Get('company/:companyId/review')\n"
        "  @ApiOperation({ summary: 'Просмотр отзывов о компании' })\n"
        "  @ApiResponse({ status: 200, description: 'Список отзывов о компании', type: ReviewWithClientResponse, isArray: true })\n"
        "  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })\n"
        "  findByCompany(",
    )

    replace_exact(
        "src/modules/review/review.controller.ts",
        "  @Delete('review/:id')\n"
        "  @ApiBearerAuth()\n"
        "  @UseGuards(JwtGuard)\n"
        "  @ApiOperation({ summary: 'Удаление своего отзыва (CLIENT)' })\n"
        "  @ApiResponse({ status: 200, description: 'Отзыв успешно удалён', type: ReviewResponse })\n"
        "  @ApiResponse({\n"
        "    status: 401,",
        "  @Delete('review/:id')\n"
        "  @ApiBearerAuth()\n"
        "  @UseGuards(JwtGuard)\n"
        "  @ApiOperation({ summary: 'Удаление своего отзыва (CLIENT)' })\n"
        "  @ApiResponse({ status: 200, description: 'Отзыв успешно удалён', type: ReviewResponse })\n"
        "  @ApiResponse({ status: 400, schema: errorSchema(400, 'Некорректный формат идентификатора'), description: 'Некорректный формат идентификатора' })\n"
        "  @ApiResponse({\n"
        "    status: 401,",
    )

    # 3. nullable: true в опциональных DTO-полях
    replace_exact(
        "src/modules/company/company.dto.ts",
        "  @ApiPropertyOptional({ example: 'Итальянская пицца на дровах' })",
        "  @ApiPropertyOptional({ type: String, nullable: true, example: 'Итальянская пицца на дровах' })",
    )
    replace_exact(
        "src/modules/company/company.dto.ts",
        "  @ApiPropertyOptional({ example: 'https://example.com/pizza.png' })",
        "  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://example.com/pizza.png' })",
    )

    replace_exact(
        "src/modules/product/product.dto.ts",
        "  @ApiPropertyOptional({ example: 'https://example.com/pepperoni.png' })\n"
        "  @IsOptional()\n"
        "  @IsUrl()\n"
        "  imageUrl?: string;\n\n"
        "  @ApiPropertyOptional({ example: true })\n"
        "  @IsOptional()\n"
        "  @IsBoolean()\n"
        "  isAvailable?: boolean;\n"
        "}\n\n"
        "export class UpdateProductDto {",
        "  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://example.com/pepperoni.png' })\n"
        "  @IsOptional()\n"
        "  @IsUrl()\n"
        "  imageUrl?: string;\n\n"
        "  @ApiPropertyOptional({ example: true })\n"
        "  @IsOptional()\n"
        "  @IsBoolean()\n"
        "  isAvailable?: boolean;\n"
        "}\n\n"
        "export class UpdateProductDto {",
    )
    replace_exact(
        "src/modules/product/product.dto.ts",
        "  @ApiPropertyOptional({ example: 'https://example.com/pepperoni.png' })\n"
        "  @IsOptional()\n"
        "  @IsUrl()\n"
        "  imageUrl?: string;\n\n"
        "  @ApiPropertyOptional({ example: true })\n"
        "  @IsOptional()\n"
        "  @IsBoolean()\n"
        "  isAvailable?: boolean;\n"
        "}",
        "  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://example.com/pepperoni.png' })\n"
        "  @IsOptional()\n"
        "  @IsUrl()\n"
        "  imageUrl?: string;\n\n"
        "  @ApiPropertyOptional({ example: true })\n"
        "  @IsOptional()\n"
        "  @IsBoolean()\n"
        "  isAvailable?: boolean;\n"
        "}",
    )

    replace_exact(
        "src/modules/review/review.dto.ts",
        "  @ApiPropertyOptional({ example: 'Очень вкусная пицца!' })",
        "  @ApiPropertyOptional({ type: String, nullable: true, example: 'Очень вкусная пицца!' })",
    )
    replace_exact(
        "src/modules/review/review.dto.ts",
        "  @ApiPropertyOptional({ example: 'Доставка чуть задержалась' })",
        "  @ApiPropertyOptional({ type: String, nullable: true, example: 'Доставка чуть задержалась' })",
    )

    # 4. Устаревшее сообщение про x-user-id
    replace_exact(
        "src/common/auth-context.ts",
        "    throw new UnauthorizedException('Заголовок x-user-id обязателен');",
        "    throw new UnauthorizedException('Необходимо войти в систему');",
    )

    # 5. Битый JSON в теле запроса -> 400 вместо 500
    replace_exact(
        "src/common/logging/all-exceptions.filter.ts",
        "    } else {\n"
        "      const err = exception as { code?: string; cause?: { code?: string } };",
        "    } else if (\n"
        "      exception instanceof SyntaxError &&\n"
        "      'status' in exception &&\n"
        "      (exception as { status?: number }).status === 400\n"
        "    ) {\n"
        "      statusCode = HttpStatus.BAD_REQUEST;\n"
        "      message = 'Некорректный JSON в теле запроса';\n"
        "    } else {\n"
        "      const err = exception as { code?: string; cause?: { code?: string } };",
    )

    # 6. OrderService: проверка остатков (amount), isAvailable при checkout, фильтр CART в GET /order
    replace_exact(
        "src/modules/order/order.service.ts",
        "    const cart = await this.getOrCreateCart(client.id);\n"
        "    const existingPosition = await db.orm.public.OrderPosition.where({\n"
        "      orderId: cart.id,\n"
        "      productId: product.id,\n"
        "    }).first();\n\n"
        "    if (existingPosition) {\n"
        "      return db.orm.public.OrderPosition.where({\n"
        "        id: existingPosition.id,\n"
        "      }).update({\n"
        "        amount: existingPosition.amount + dto.amount,\n"
        "      });\n"
        "    }",
        "    const cart = await this.getOrCreateCart(client.id);\n"
        "    const existingPosition = await db.orm.public.OrderPosition.where({\n"
        "      orderId: cart.id,\n"
        "      productId: product.id,\n"
        "    }).first();\n\n"
        "    const totalAmount = (existingPosition?.amount ?? 0) + dto.amount;\n"
        "    if (totalAmount > product.amount) {\n"
        "      throw new BadRequestException('Недостаточно товара на складе');\n"
        "    }\n\n"
        "    if (existingPosition) {\n"
        "      return db.orm.public.OrderPosition.where({\n"
        "        id: existingPosition.id,\n"
        "      }).update({\n"
        "        amount: totalAmount,\n"
        "      });\n"
        "    }",
    )

    replace_exact(
        "src/modules/order/order.service.ts",
        "    const products = await db.orm.public.Product.where({\n"
        "      companyId: dto.companyId,\n"
        "    }).all();\n"
        "    const productIds = new Set(products.map((product) => product.id));\n"
        "    const positions = cart.positions.filter((position) =>\n"
        "      productIds.has(position.productId),\n"
        "    );\n\n"
        "    if (positions.length === 0) {\n"
        "      throw new BadRequestException('В корзине нет товаров этой компании');\n"
        "    }\n\n"
        "    const number = await this.generateOrderNumber();\n\n"
        "    return db.transaction(async (tx) => {\n"
        "      const order = await tx.orm.public.Order.create({\n"
        "        clientId: client.id,\n"
        "        status: 'NEW',\n"
        "        address: dto.address,\n"
        "        number,\n"
        "      });\n"
        "      for (const position of positions) {\n"
        "        await tx.orm.public.OrderPosition.where({ id: position.id }).update({\n"
        "          orderId: order.id,\n"
        "        });\n"
        "      }\n"
        "      return order;\n"
        "    });",
        "    const products = await db.orm.public.Product.where({\n"
        "      companyId: dto.companyId,\n"
        "    }).all();\n"
        "    const productMap = new Map(products.map((product) => [product.id, product]));\n"
        "    const positions = cart.positions.filter((position) =>\n"
        "      productMap.has(position.productId),\n"
        "    );\n\n"
        "    if (positions.length === 0) {\n"
        "      throw new BadRequestException('В корзине нет товаров этой компании');\n"
        "    }\n\n"
        "    for (const position of positions) {\n"
        "      const product = productMap.get(position.productId)!;\n"
        "      if (product.isAvailable === false) {\n"
        "        throw new BadRequestException(`Товар «${product.name}» недоступен`);\n"
        "      }\n"
        "      if (position.amount > product.amount) {\n"
        "        throw new BadRequestException(\n"
        "          `Недостаточно товара «${product.name}» на складе`,\n"
        "        );\n"
        "      }\n"
        "    }\n\n"
        "    const number = await this.generateOrderNumber();\n\n"
        "    return db.transaction(async (tx) => {\n"
        "      const order = await tx.orm.public.Order.create({\n"
        "        clientId: client.id,\n"
        "        status: 'NEW',\n"
        "        address: dto.address,\n"
        "        number,\n"
        "      });\n"
        "      for (const position of positions) {\n"
        "        const product = productMap.get(position.productId)!;\n"
        "        await tx.orm.public.OrderPosition.where({ id: position.id }).update({\n"
        "          orderId: order.id,\n"
        "        });\n"
        "        await tx.orm.public.Product.where({ id: product.id }).update({\n"
        "          amount: product.amount - position.amount,\n"
        "        });\n"
        "      }\n"
        "      return order;\n"
        "    });",
    )

    replace_exact(
        "src/modules/order/order.service.ts",
        "    if (user.role === 'CLIENT') {\n"
        "      const client = await db.orm.public.Client.where({\n"
        "        userId: user.id,\n"
        "      }).first();\n"
        "      if (!client) return [];\n"
        "      return db.orm.public.Order.where({ clientId: client.id })\n"
        "        .include('positions')\n"
        "        .all();\n"
        "    }",
        "    if (user.role === 'CLIENT') {\n"
        "      const client = await db.orm.public.Client.where({\n"
        "        userId: user.id,\n"
        "      }).first();\n"
        "      if (!client) return [];\n"
        "      const orders = await db.orm.public.Order.where({ clientId: client.id })\n"
        "        .include('positions')\n"
        "        .all();\n"
        "      return orders.filter((order) => order.status !== 'CART');\n"
        "    }",
    )

    # 7. Обновить тесты order.service.spec.ts под новые проверки
    replace_exact(
        "src/modules/order/order.service.spec.ts",
        "        new UnauthorizedException('Заголовок x-user-id обязателен'),",
        "        new UnauthorizedException('Необходимо войти в систему'),",
    )

    replace_exact(
        "src/modules/order/order.service.spec.ts",
        "    it('добавляет новый товар в корзину', async () => {\n"
        "      const product = { id: 'prod-1', cost: 590 };",
        "    it('добавляет новый товар в корзину', async () => {\n"
        "      const product = { id: 'prod-1', cost: 590, amount: 10, isAvailable: true };",
    )

    replace_exact(
        "src/modules/order/order.service.spec.ts",
        "    it('увеличивает количество, если товар уже есть в корзине', async () => {\n"
        "      const product = { id: 'prod-1', cost: 590 };",
        "    it('увеличивает количество, если товар уже есть в корзине', async () => {\n"
        "      const product = { id: 'prod-1', cost: 590, amount: 10, isAvailable: true };",
    )

    replace_exact(
        "src/modules/order/order.service.spec.ts",
        "  describe('checkout', () => {\n"
        "    const cart = {\n"
        "      id: 'cart-1',\n"
        "      positions: [\n"
        "        { id: 'pos-1', productId: 'prod-1' },\n"
        "        { id: 'pos-2', productId: 'prod-2' },\n"
        "      ],\n"
        "    };\n"
        "    const dto = { companyId: 'company-1', address: 'ул. Ленина, 10' };\n"
        "    const setup = (companyProducts: { id: string }[]) => {\n"
        "      vi.mocked(requireClient).mockResolvedValue({\n"
        "        user: mockClientUser as never,\n"
        "        client: mockClient as never,\n"
        "      });\n"
        "      vi.mocked(db.orm.public.Order.where).mockReturnValueOnce({\n"
        "        include: vi.fn().mockReturnValue({\n"
        "          first: vi.fn().mockResolvedValue(cart),\n"
        "        }),\n"
        "      } as never);\n"
        "      vi.mocked(db.orm.public.Product.where).mockReturnValue({\n"
        "        all: vi.fn().mockResolvedValue(companyProducts),\n"
        "      } as never);\n"
        "    };\n\n"
        "    it('переносит в новый заказ только товары выбранной компании', async () => {\n"
        "      const update = vi.fn();\n"
        "      setup([{ id: 'prod-1' }]);\n"
        "      vi.mocked(db.orm.public.Order.where).mockReturnValueOnce({\n"
        "        first: vi.fn().mockResolvedValue(null),\n"
        "      } as never);\n"
        "      vi.mocked(db.transaction).mockImplementation(((\n"
        "        run: (tx: unknown) => unknown,\n"
        "      ) => run(db)) as never);\n"
        "      vi.mocked(db.orm.public.Order.create).mockResolvedValue({\n"
        "        id: 'order-new',\n"
        "      } as never);\n"
        "      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({\n"
        "        update,\n"
        "      } as never);\n\n"
        "      await orderService.checkout('user-1', dto);\n\n"
        "      expect(update).toHaveBeenCalledTimes(1);\n"
        "      expect(update).toHaveBeenCalledWith({ orderId: 'order-new' });\n"
        "    });",
        "  describe('checkout', () => {\n"
        "    const cart = {\n"
        "      id: 'cart-1',\n"
        "      positions: [\n"
        "        { id: 'pos-1', productId: 'prod-1', amount: 1 },\n"
        "        { id: 'pos-2', productId: 'prod-2', amount: 1 },\n"
        "      ],\n"
        "    };\n"
        "    const dto = { companyId: 'company-1', address: 'ул. Ленина, 10' };\n"
        "    const setup = (\n"
        "      companyProducts: {\n"
        "        id: string;\n"
        "        name?: string;\n"
        "        amount?: number;\n"
        "        isAvailable?: boolean;\n"
        "      }[],\n"
        "    ) => {\n"
        "      vi.mocked(requireClient).mockResolvedValue({\n"
        "        user: mockClientUser as never,\n"
        "        client: mockClient as never,\n"
        "      });\n"
        "      vi.mocked(db.orm.public.Order.where).mockReturnValueOnce({\n"
        "        include: vi.fn().mockReturnValue({\n"
        "          first: vi.fn().mockResolvedValue(cart),\n"
        "        }),\n"
        "      } as never);\n"
        "      vi.mocked(db.orm.public.Product.where).mockReturnValueOnce({\n"
        "        all: vi.fn().mockResolvedValue(companyProducts),\n"
        "      } as never);\n"
        "    };\n\n"
        "    it('переносит в новый заказ только товары выбранной компании', async () => {\n"
        "      const update = vi.fn();\n"
        "      const productUpdate = vi.fn();\n"
        "      setup([\n"
        "        { id: 'prod-1', name: 'Пицца Маргарита', amount: 10, isAvailable: true },\n"
        "      ]);\n"
        "      vi.mocked(db.orm.public.Order.where).mockReturnValueOnce({\n"
        "        first: vi.fn().mockResolvedValue(null),\n"
        "      } as never);\n"
        "      vi.mocked(db.transaction).mockImplementation(((\n"
        "        run: (tx: unknown) => unknown,\n"
        "      ) => run(db)) as never);\n"
        "      vi.mocked(db.orm.public.Order.create).mockResolvedValue({\n"
        "        id: 'order-new',\n"
        "      } as never);\n"
        "      vi.mocked(db.orm.public.OrderPosition.where).mockReturnValue({\n"
        "        update,\n"
        "      } as never);\n"
        "      vi.mocked(db.orm.public.Product.where).mockReturnValueOnce({\n"
        "        update: productUpdate,\n"
        "      } as never);\n\n"
        "      await orderService.checkout('user-1', dto);\n\n"
        "      expect(update).toHaveBeenCalledTimes(1);\n"
        "      expect(update).toHaveBeenCalledWith({ orderId: 'order-new' });\n"
        "      expect(productUpdate).toHaveBeenCalledWith({ amount: 9 });\n"
        "    });",
    )

    # 8. Скрывать удалённые компании в GET /company + обновить тест
    replace_exact(
        "src/modules/company/company.service.ts",
        "  findAll() {\n"
        "    return db.orm.public.Company.all();\n"
        "  }",
        "  async findAll() {\n"
        "    const companies = await db.orm.public.Company.include('user').all();\n"
        "    return companies\n"
        "      .filter((company) => company.user.password !== '')\n"
        "      .map(({ user: _user, ...company }) => company);\n"
        "  }",
    )

    replace_exact(
        "src/modules/company/company.service.spec.ts",
        "        Company: {\n"
        "          all: vi.fn(),\n"
        "          where: vi.fn(),\n"
        "        },",
        "        Company: {\n"
        "          include: vi.fn(),\n"
        "          where: vi.fn(),\n"
        "        },",
    )

    replace_exact(
        "src/modules/company/company.service.spec.ts",
        "  it('возвращает список всех компаний', async () => {\n"
        "    const companies = [\n"
        "      { id: 'company-1', name: 'Пицца Рим' },\n"
        "      { id: 'company-2', name: 'Суши Токио' },\n"
        "    ];\n"
        "    vi.mocked(db.orm.public.Company.all).mockResolvedValue(companies as never);\n\n"
        "    const result = await companyService.findAll();\n\n"
        "    expect(result).toEqual(companies);\n"
        "  });",
        "  it('возвращает список всех активных компаний', async () => {\n"
        "    const companies = [\n"
        "      { id: 'company-1', name: 'Пицца Рим', user: { password: 'hash' } },\n"
        "      { id: 'company-2', name: 'Суши Токио', user: { password: 'hash' } },\n"
        "      { id: 'company-3', name: 'Удалённая компания', user: { password: '' } },\n"
        "    ];\n"
        "    vi.mocked(db.orm.public.Company.include).mockReturnValue({\n"
        "      all: vi.fn().mockResolvedValue(companies),\n"
        "    } as never);\n\n"
        "    const result = await companyService.findAll();\n\n"
        "    expect(result).toEqual([\n"
        "      { id: 'company-1', name: 'Пицца Рим' },\n"
        "      { id: 'company-2', name: 'Суши Токио' },\n"
        "    ]);\n"
        "  });",
    )

    print("\nГотово! Все исправления применены.")


if __name__ == "__main__":
    main()